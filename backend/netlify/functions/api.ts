import { Handler } from "@netlify/functions";
import serverless from "serverless-http";
import app from "../../src";

const handler: Handler = serverless(app) as unknown as Handler;
export { handler };
