#!/usr/bin/env node
// A small Model Context Protocol server for the kitchen's hazard and control catalogue.
//
// The Open Agentic Web specification treats MCP as the baseline for tools and data, so the
// dataset behind the safety plans is also served this way: any agent that can reach an MCP
// server can read the same controls the Beit Salama page builds its plans from.
//
// It speaks JSON-RPC over stdin and stdout, one JSON object per line, and has no
// dependencies. Point it at the published catalogue:
//
//   node community/mcp-hazards/server.mjs
//   node community/mcp-hazards/server.mjs --data salama/safety-data/hazards.json
//
// Try it by hand:
//
//   printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
//     '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
//     '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"list_process_steps","arguments":{}}}' \
//     | node community/mcp-hazards/server.mjs
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const argument = process.argv.indexOf("--data");
const dataPath = argument === -1
  ? resolve(here, "../../salama/safety-data/hazards.json")
  : resolve(process.cwd(), process.argv[argument + 1]);

/**
 * The catalogue this server answers from.
 *
 * @type {{processSteps: object[], monitoringStations: object[], workedExamples: object[], allergenVocabulary: object, standards: object[]}}
 */
const catalogue = JSON.parse(readFileSync(dataPath, "utf8"));

/**
 * The tools this server offers, in the shape tools/list returns.
 */
const TOOLS = [
  {
    name: "list_process_steps",
    description: "List the kitchen's process steps with the kind of control each one is and its critical limit. Start here, then ask for one step in full.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_step",
    description: "Read one process step in full: the hazard, the control, the critical limit, the monitoring, the corrective action and the record kept.",
    inputSchema: {
      type: "object",
      properties: {
        stepId: {
          type: "string",
          description: "Step id from list_process_steps, such as \"bake\" or \"cold_hold\".",
        },
      },
      required: ["stepId"],
      additionalProperties: false,
    },
  },
  {
    name: "list_stations",
    description: "List the stations a kitchen takes readings at, with the limit that applies to each and what to do when a reading is outside it.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "search_hazards",
    description: "Find the process steps whose text mentions a word or phrase, such as \"allergen\", \"cooling\" or \"Listeria\".",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The word or phrase to look for, in any case.",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "list_worked_examples",
    description: "List the products this catalogue has been worked through for, with their allergens, what they may contain and the steps each one goes through.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

/**
 * Turn a result into an MCP tool result.
 *
 * @param value Any JSON value.
 * @returns {{content: {type: string, text: string}[]}}
 */
function result(value) {
  return {content: [{type: "text", text: JSON.stringify(value, null, 2)}]};
}

/**
 * Answer one tool call.
 *
 * @param name The tool's name.
 * @param args Its arguments.
 * @returns The MCP tool result.
 * @throws Error When the tool or its arguments are wrong.
 */
function call(name, args = {}) {
  if (name === "list_process_steps") {
    return result(catalogue.processSteps.map((step) => ({
      id: step.id,
      name: step.name,
      kind: step.kind,
      criticalControlPoint: step.criticalControlPoint,
      criticalLimit: step.criticalLimit,
    })));
  }
  if (name === "get_step") {
    const step = catalogue.processSteps.find((entry) => entry.id === args.stepId);
    if (!step) {
      throw new Error(`No process step has the id "${args.stepId}". The steps are: ${catalogue.processSteps.map((entry) => entry.id).join(", ")}.`);
    }
    return result(step);
  }
  if (name === "list_stations") {
    return result(catalogue.monitoringStations);
  }
  if (name === "search_hazards") {
    const query = String(args.query || "").toLowerCase();
    if (!query) {
      throw new Error("Give a word or phrase to look for.");
    }
    const found = catalogue.processSteps.filter((step) => JSON.stringify(step).toLowerCase().includes(query));
    return result({
      query: query,
      matches: found.map((step) => ({id: step.id, name: step.name, criticalLimit: step.criticalLimit})),
    });
  }
  if (name === "list_worked_examples") {
    return result(catalogue.workedExamples);
  }
  throw new Error(`Unknown tool "${name}". This server offers: ${TOOLS.map((tool) => tool.name).join(", ")}.`);
}

/**
 * Answer one JSON-RPC message, or return null for a notification.
 *
 * @param message The parsed message.
 * @returns The response object, or null.
 */
function handle(message) {
  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: id,
      result: {
        protocolVersion: params?.protocolVersion || "2025-06-18",
        capabilities: {tools: {listChanged: false}},
        serverInfo: {name: "salama-hazards", version: "1.0.0"},
      },
    };
  }
  if (isNotification) {
    // notifications/initialized and anything else with no id needs no answer.
    return null;
  }
  if (method === "ping") {
    return {jsonrpc: "2.0", id: id, result: {}};
  }
  if (method === "tools/list") {
    return {jsonrpc: "2.0", id: id, result: {tools: TOOLS}};
  }
  if (method === "tools/call") {
    try {
      return {jsonrpc: "2.0", id: id, result: call(params?.name, params?.arguments)};
    } catch (error) {
      // A tool that refuses says so in its result, with isError, so the caller can read it.
      return {
        jsonrpc: "2.0",
        id: id,
        result: {content: [{type: "text", text: String(error.message || error)}], isError: true},
      };
    }
  }
  return {
    jsonrpc: "2.0",
    id: id,
    error: {code: -32601, message: `This server does not offer "${method}".`},
  };
}

const lines = createInterface({input: process.stdin, terminal: false});
lines.on("line", (line) => {
  const text = line.trim();
  if (!text) {
    return;
  }
  let message = null;
  try {
    message = JSON.parse(text);
  } catch (error) {
    process.stdout.write(`${JSON.stringify({jsonrpc: "2.0", id: null, error: {code: -32700, message: "That line is not JSON."}})}\n`);
    return;
  }
  const response = handle(message);
  if (response) {
    process.stdout.write(`${JSON.stringify(response)}\n`);
  }
});
