/*
 * Chapter copy. One source of truth: main.js uses it for the animated
 * captions, the chapter nav and the text version.
 * Keep facts in line with the sources listed on the page.
 */
window.CHAPTERS = [
  {
    id: "type",
    nav: "Type",
    kicker: "You type",
    title: "It starts with a message.",
    body: "You ask a normal question, like whether you need an umbrella in Lagos today. To you it's a sentence. To the model it's just text that still has to be turned into something it can work with.",
    fact: "Nothing has left your laptop yet."
  },
  {
    id: "send",
    nav: "Send",
    kicker: "You press Send",
    title: "Your message leaves the building.",
    body: "The app packs your message together with the conversation so far and any instructions and tools it uses, and sends the whole bundle as one request to Claude.",
    fact: "With the Claude API, each request carries the whole conversation so far, not just the new line."
  },
  {
    id: "tokens",
    nav: "Tokens",
    kicker: "Tokens",
    title: "Words become tokens.",
    body: "The text is split into tokens, the smallest units the model reads. A token can be a whole word, part of a word, a single character or even a byte. Each one maps to a number.",
    fact: "How many characters fit in a token depends on the model and the language."
  },
  {
    id: "context",
    nav: "Context",
    kicker: "The context window",
    title: "Everything has to fit in its working memory.",
    body: "The context window is all the text the model can look at for this reply: the system prompt, earlier messages, tool definitions, your message, and the reply it's about to write, thinking included.",
    fact: "Current Claude models, like Claude Opus 5.5, have a context window of up to 1 million tokens. More isn't always better: very long contexts can blur recall."
  },
  {
    id: "model",
    nav: "Model",
    kicker: "The model",
    title: "One token at a time, it predicts what comes next.",
    body: "Claude is a large language model. It was pretrained on a huge amount of text to predict the next word from the words before it, then trained with human feedback (RLHF) to be a helpful assistant. Writing a reply means predicting a token, adding it, and predicting again.",
    fact: "This picture is simplified. The real network is vastly bigger."
  },
  {
    id: "think",
    nav: "Thinking",
    kicker: "Thinking",
    title: "For harder questions, it can think first.",
    body: "With thinking turned on, Claude works through the problem in thinking blocks before it answers. With adaptive thinking it decides for itself how much thinking a question needs.",
    fact: "Thinking tokens count toward the context window and are billed as output."
  },
  {
    id: "tools",
    nav: "Tools",
    kicker: "Tool use",
    title: "It asks for a tool. Your app does the work.",
    body: "Claude doesn't know today's weather from its training. So it stops with stop_reason \"tool_use\" and a structured request. Your app runs the tool, sends back a tool_result, and Claude continues with real data.",
    fact: "In the docs' words: the model never runs anything on its own. Some tools, like web search and code execution, run on Anthropic's servers instead."
  },
  {
    id: "mcp",
    nav: "MCP",
    kicker: "MCP",
    title: "MCP: one standard plug for every tool.",
    body: "The Model Context Protocol is an open-source standard for connecting AI apps to outside systems. The app (the host) opens one client per MCP server. Servers offer tools, resources and prompts, and they all speak the same JSON-RPC 2.0 messages.",
    fact: "The MCP docs compare it to a USB-C port for AI applications."
  },
  {
    id: "features",
    nav: "Features",
    kicker: "What else it can do",
    title: "The same loop powers a lot of features.",
    body: "Images and PDFs are turned into input the model can read. Web search, code execution and the memory tool are tools. Citations and structured outputs shape the answer. Prompt caching reuses a repeated start of a prompt to save time and cost.",
    fact: "Different features, one idea: everything goes in and out through the context window."
  },
  {
    id: "stream",
    nav: "Stream",
    kicker: "Streaming",
    title: "The reply streams back token by token.",
    body: "Apps usually ask for a streamed response. Instead of waiting for the full answer, they receive server-sent events as each piece is generated, which is why replies appear to type themselves.",
    fact: "Events arrive in order: message_start, content blocks with deltas, message_delta, message_stop."
  },
  {
    id: "reply",
    nav: "Reply",
    kicker: "Back on your screen",
    title: "Boom. You've got your reply.",
    body: "The tokens are turned back into text and land in the chat. From the outside it looked like a few seconds of typing. Inside, it was tokens, a context window, a model, a tool call and a stream.",
    fact: "Send another message and the whole trip starts again, with this reply now part of the context."
  }
];
