---
date: '2024-02-15'
title: "The End of Websites: Why We're Moving to a Conversational Web"
draft: false
description: "Why traditional websites matter less when AI assistants interact with services directly through APIs and structured protocols."
---

Traditional websites are not going to vanish overnight, but their central role is starting to fade. For roughly thirty years, using the web has meant opening pages, scrolling, filling out forms, and hunting for information by hand. That worked well enough when people were the only ones operating the browser, even when it felt slow and repetitive. Now we are starting to delegate more of those tasks to software we talk to in plain language, and software has no reason to browse a website the way a human does.

## Why the page model is awkward

Think about what buying car insurance looks like today. You search Google, click through five or ten insurer sites, type the same vehicle and driving history into slightly different forms, and compare quotes manually — or rely on a comparison site that only covers a small slice of the market. Something that ought to take a minute ends up taking an afternoon.

Compare that with asking an assistant: "Find me car insurance for a 2019 Honda Civic, clean driving record, $500 deductible." In principle, software can query dozens of insurers directly, normalize the terms, and come back with the three best options in under a minute. Early versions of that workflow are no longer distant research; the basic building blocks are starting to ship.

## What is actually changing

ChatGPT already connects to external services like flight booking through plugins, Claude can work through spreadsheets and write code, and phone assistants like Siri control home devices directly. Beneath those individual features is a clear pattern: AI assistants are learning to call tools, and the tools they work well with are APIs, function calls, and structured data rather than HTML pages.

When an assistant sits between a user and your product, much of what web teams spend time polishing stops being the primary interface. Landing-page layout, conversion funnels, and A/B-tested button colors matter when a person is clicking through your site; an agent only cares whether it can understand what your service offers and invoke it reliably through code.

## The protocols underneath

Plain APIs are only the starting point. Much of the interesting work is moving toward interfaces designed specifically so AI systems can discover and use services without fragile screen scraping:

- **MCP (Model Context Protocol)** for connecting AI systems directly to data sources and tools.
- **Function calling** so models can trigger concrete actions across external services.
- **OpenAPI specifications** serving as machine-readable descriptions of what a service supports.
- **Structured data** (in the spirit of schema.org) making catalogs, pricing, and rules unambiguous to software.

Teams investing in clean machine-readable interfaces now are preparing for a web where software handles a growing share of customer interactions.

## What shrinks and what grows

If less routine traffic passes through human browsers, the balance of effort across web work shifts with it. Practices built around human attention — traditional SEO, banner ads, landing-page tuning, and much of conventional agency web design — face steady pressure as fewer users click through lists of search results themselves.

On the other side, work that makes services legible and dependable for software becomes much more valuable: API design and documentation, structured data markup, function-calling interfaces, prompt engineering, and direct data partnerships.

## New gatekeepers

There is also a familiar distribution problem emerging. For two decades, Google controlled much of website traffic. As users move toward conversational assistants, the companies running those assistants — OpenAI, Anthropic, Apple, and a handful of others — start playing a similar gatekeeping role.

Whichever services those assistants can discover, trust, and call will capture the interaction, while services that are hard for an agent to reach or integrate with risk becoming invisible. The shift from search rankings to assistant integrations is still early, and most organizations have barely started thinking about it.

## Questions worth asking now

If you build or run an online service, three practical questions are worth thinking through:

- If search traffic dropped sharply, how would people — or their assistants — find your service?
- Could an AI agent figure out what you do from your API documentation and schemas alone?
- Could it actually use your service end to end without a person clicking through a browser?

Most people still browse the web much as they did in 2005, and human browsing is not going away anytime soon — especially for reading, exploration, and decisions where you want to look around yourself. For routine lookups and transactions, though, direct software-to-software interaction is clearly the easier path, and companies that make their services usable by agents early will have far more options as habits change.
