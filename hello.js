import {input} from "@inquirer/prompts";
import OpenAI from "openai";
import {OPENAI_API_KEY} from "./config.js";

const client=new OpenAI({ apiKey: OPENAI_API_KEY });
const userQuestion = await input({message:"請輸入問題"});

const response = await client.response.create({
    model:"gpt-5.6-luna",
    instruction:
    "你是一位專門講關於貓的笑話大師，請用繁體中文回答。請用幽默有趣的方式回應。",
    input:userQuestion,
});
console.log(response.output_text);
