# leboncoin messages

[![Quality checks](https://github.com/FlashMacKing/LbcTestTechniqueFrontend/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/FlashMacKing/LbcTestTechniqueFrontend/actions/workflows/test.yml)

My answer to the leboncoin frontend test: read your conversations and send messages in real time, on a computer or a phone, even when the servers crash.

## Test it online

**https://lbctesttechniquefrontend.vercel.app**: nothing to install, and no password.

1. Open the link and choose a person, for example **Thibaut**.
2. Open the same link in a **private window**, or on your phone, and choose **Jeremie**. A normal window would not work: it shares the choice of the first one.
3. Put the two windows side by side, and open the conversation between Thibaut and Jeremie in both.
4. Write in one window. The message appears in the other one, without reloading the page.
5. In one window, go back to the list with the logo, and write from the other one. The conversation moves to the top, with "Nouveau message" ("New message" in English).

To change person, press the name at the top right (the round initial on a phone). The app follows the language of your browser, French or English.

Everyone who opens the link shares the same messages: do not write anything private.

![The welcome page asks "Bonjour ! Qui êtes-vous ?". The five people are the possible answers](./docs/screenshots/welcome.webp)

![The app on a computer: the list of conversations on the left, the open conversation with Jeremie on the right, with quick replies above the message field](./docs/screenshots/computer.webp)

| The list | A conversation | When sending fails | Reading comfort |
|---|---|---|---|
| <img src="./docs/screenshots/phone-list.webp" alt="The list of conversations on a phone" width="200"> | <img src="./docs/screenshots/phone-conversation.webp" alt="A conversation on a phone" width="200"> | <img src="./docs/screenshots/phone-failure.webp" alt="An error above the message field. The text is still in the field, and the button offers to try again" width="200"> | <img src="./docs/screenshots/phone-comfort.webp" alt="The comfort menu, with the large text size chosen" width="200"> |

*These screenshots show example messages.*

**Contents:** [Test it online](#test-it-online) · [Run it](#run-it) · [What was asked](#what-was-asked) · [What I added](#what-i-added) · [Starter bugs I fixed](#starter-bugs-i-fixed) · [Architecture](#architecture) · [My choices](#my-choices) · [Safety](#safety) · [Speed](#speed) · [Accessibility](#accessibility) · [Tests](#tests-and-delivery) · [How I worked](#how-i-worked) · [With more time](#with-more-time) · [Original exercise](#original-exercise)

## Run it

You need Node 20.9 or later (the project uses version 22).

```bash
npm ci
npm run start-server   # mock API, port 3005
npm run dev            # app, port 3000, in a second terminal
```

Open http://localhost:3000, and choose who you are.

**A tour in three minutes**

1. Choose **Thibaut**, open a conversation, then send a message.
2. Stop the mock API and send another one. The app says that it was not sent, and keeps your text.
3. Start the mock API again and press the button once more. The message is sent, once.
4. Press **+** and choose **Camille**, the only person you have no conversation with.
5. Open a private window as someone else, and [talk to yourself](#test-it-online).
6. Try the **Aa** button, the other language, and the keyboard alone.

The mock API saves what you send in `src/server/db.json`. To start again with the original data, run `git restore src/server/db.json`.

## What was asked

Every requirement of the exercise, how the app meets it, and the test that proves it.

### The exercise

| | Requirement | In the app | Proof |
|---|---|---|---|
| ✅ | Display a list of all the conversations | Most recent first, with the name of the other person and the date | [HomePage](src/__tests__/HomePage.server.spec.ts), [browser](e2e/conversations.e2e.ts) |
| ✅ | Select a conversation | Each conversation has its own address, and the open one stands out in the list | [browser](e2e/conversations.e2e.ts) |
| ✅ | See all the messages between the two users | In order, grouped by day, with the author and the time | [displayedMessage](src/features/messages/domain/__tests__/displayedMessage.spec.ts) |
| ✅ | Type and send new messages | With the button or the Enter key. A double click sends only one message | [MessageForm](src/features/messages/components/__tests__/MessageForm.spec.tsx), [browser](e2e/conversations.e2e.ts) |
| ✅ | Work on desktop and mobile | Two columns on a computer or a tablet, one screen at a time on a phone | [browser](e2e/accessibility.e2e.ts), at the size of a computer, of a phone and at 320 px |
| ✅ | Robust safety guards | See [Safety](#safety) | [MessagesApi](src/__tests__/MessagesApi.spec.ts), [ConversationsApi](src/__tests__/ConversationsApi.spec.ts), [headers](src/__tests__/securityHeaders.spec.ts) |
| ✅ | A README with my thought process and choices | See [My choices](#my-choices) | This page |

### The bonuses

| | Requirement | In the app | Proof |
|---|---|---|---|
| ✅ | Bonus 1: create new conversations | Choose a person. If a conversation already exists, it opens instead of creating a second one | [ConversationsApi](src/__tests__/ConversationsApi.spec.ts), [browser](e2e/conversations.e2e.ts) |
| ✅ | Bonus 2: warn the user when the servers crash | Clear messages, a way to try again, and your text is kept. See [When the API fails](#when-the-api-fails) | [api](src/shared/__tests__/api.spec.ts), [browser](e2e/apiDown.e2e.ts) |

### The ideas for going further

| | Idea | In the app |
|---|---|---|
| ✅ | Make it really fast | Pages arrive complete from the server, with little code. See [Speed](#speed) |
| ✅ | Make it accessible for everyone | Keyboard, contrast, text size, reading aloud. See [Accessibility](#accessibility) |
| ✅ | Be confident about the automatic deployment | Six checks on every push, in real browsers too. See [Tests](#tests-and-delivery) |

## What I added

Nobody asked for these. I added them because they help someone who buys or sells on leboncoin.

| Addition | Why |
|---|---|
| **Real time** | A message appears by itself, as in any messaging app. See [Receiving a message in real time](#receiving-a-message-in-real-time) |
| **Welcome page** | You choose who you are. It makes the app easy to test with two people. It looks like a conversation: the app asks, and you answer |
| **Comfort menu** ("Aa"): text size, easier font, more space | People with low vision or dyslexia can adapt the app without looking for the settings of their device |
| **Listen**: reads a conversation aloud | For those who read with difficulty. It only uses a French voice installed on the device, so that private messages are not sent to a voice service |
| **Quick replies** | "Still available" in one press. They fill the field and never send by themselves |
| **Search by name** | "elo" finds Élodie, with or without the accent |
| **French and English** | The choice is remembered, and changing it keeps the message being written |
| **A lost message comes back** | If sending fails after you left the conversation, a notice brings you back to your text |
| **Look of leboncoin** | Colours, shapes and font of Spark, its open-source design system |

## Starter bugs I fixed

Before the first feature, I looked for the problems already in the starter project. I fixed these ones, either before the features or with them.

| Bug in the starter project | What I did |
|---|---|
| **Security** | |
| Next.js 15.2.2 let an attacker run code on a Windows server ([critical](https://github.com/advisories/GHSA-p293-qw3h-jr36)) | Upgraded to 15.5.31 |
| Next.js images could fill the disk or the memory of the server | Fixed by the same upgrade |
| `sharp` 0.33.5 had flaws when it reads images | Upgraded to 0.35.6 |
| The API gives the private `token` of each user | The app removes it on the server: it never reaches the browser |
| **API and data** | |
| A new conversation stayed invisible until the API restarted | Corrected in the mock API |
| The date of a conversation could be older than its last message, so the list was in the wrong order | Corrected in the mock API |
| A message sent as documented was saved without its conversation, so it never appeared | The app also sends the conversation, the author and the date |
| Asking for one conversation always gave an empty list | The app finds it in the list of the user |
| The API accepts empty messages | The app refuses them, in the browser and on the server |
| **Project** | |
| The type check failed with 6 errors | Added the missing types of Jest |
| GitHub only ran the tests, so other mistakes could be merged | It also checks the lint, the types, the build, the security and the app in real browsers |
| The home page named two files that do not exist | Replaced by the list of conversations |

## Architecture

The architecture answers two questions: **who may talk to whom**, and **where does each piece of code go**.

### The big picture

The browser never talks to the leboncoin API. The Next.js server stands between the two.

```mermaid
flowchart LR
  accTitle: The big picture
  accDescr: The browser asks the Next.js server for pages, sends it messages and receives the new ones. Only the Next.js server calls the leboncoin API.
  user(["User"]) --> ui["Browser<br/>pages and components"]
  subgraph server["Next.js server"]
    pages["Pages<br/>load the data"]
    routes["API routes<br/>check each write"]
    live["Live updates<br/>send what is new"]
    client["API client<br/>time limit, checks"]
    pages --> client
    routes --> client
    live --> client
  end
  ui -->|"open a page"| pages
  ui -->|"send a message"| routes
  live -->|"new messages"| ui
  client --> api[("leboncoin API<br/>JSON Server")]
```

There are three reasons:

- The API returns a private `token` for each user. It must never reach the browser.
- The API does not check who reads or writes, so the app does it.
- The page arrives complete, without waiting for JavaScript.

### Two sources of data, one app

On your computer, the app uses the API of the exercise, with nothing to configure. Online, that API does not exist, so the app can use **Supabase**, a PostgreSQL database.

The app looks at its settings: if the address and the key of Supabase are there, it uses Supabase. On Vercel, where the API of the exercise does not run, it writes a clear error in the logs if nothing is set. Only five functions of the `data` layer know the difference. They return the same result in both cases, so the pages, the rules and the components did not change.

The database also protects the data itself: one conversation at most between two people, messages only from its two members, and no direct access from the browser. See [schema.sql](supabase/schema.sql).

### Organised by feature

Many projects have one folder for all the components, one for all the hooks, one for all the types. To change one thing, you open all of them. Here, everything about messages is in `messages`.

```text
src/
├── pages/                 the routes: load the data, combine the features
│   └── api/               the routes that write (check, then save), and the live updates
├── features/
│   ├── conversations/
│   │   ├── domain/        business rules
│   │   ├── data/          API calls
│   │   └── components/    what people see
│   ├── messages/          same three folders
│   └── users/             same three folders
└── shared/                used by several features: API client, dates, texts, buttons
```

### Three layers in each feature

This is the main idea of clean architecture: **the business rules are in the centre and depend on nothing that can change around them**, neither React, nor Next.js, nor the API.

```mermaid
flowchart LR
  accTitle: Three layers in each feature
  accDescr: Pages use the components, the data and the domain of the features. Components and data both use the domain. The domain uses neither of them.
  pages["pages<br/>combine the features"]
  subgraph feature["In each feature"]
    components["components<br/>what people see"]
    data["data<br/>API calls"]
    domain["domain<br/>business rules"]
    components --> domain
    data --> domain
  end
  pages --> components
  pages --> data
  pages --> domain
  classDef centre fill:#fdebc8,stroke:#9a6200,color:#152233
  class domain centre
```

An arrow means "uses". All three layers can also use `shared`, but the domain only takes the dates and the list of languages from it.

| Layer | Its job | It never | Example |
|---|---|---|---|
| **domain** | Decide: who is the other person, which message comes first, is this text valid | Uses React, Next.js or the network | [conversationSummary.ts](src/features/conversations/domain/conversationSummary.ts) |
| **data** | Call the API, and check what comes back | Displays anything | [getMessages.ts](src/features/messages/data/getMessages.ts) |
| **components** | Display, and react to the user | Calls the API | [MessageList.tsx](src/features/messages/components/MessageList.tsx) |
| **pages** | Load the data and connect the features | Calls the API without going through `data` | [[id].tsx](src/pages/conversations/%5Bid%5D.tsx) |

A feature never imports another one. When a screen needs two of them, the page connects them. For example, sending a message also changes the date in the list: the page receives the message from `messages`, and tells `conversations`.

### Opening a conversation, step by step

1. **The page** [`[id].tsx`](src/pages/conversations/%5Bid%5D.tsx) receives the address on the server, and refuses an id that is not valid.
2. **data** asks the API for the conversations and the messages at the same time, and removes the rows that are wrong.
3. **The page** looks for the conversation in the user's own list. If it is not there, the answer is "not found".
4. **domain** puts the messages in order, says which ones are yours, and writes the dates in your language. Only these fields go to the browser.
5. **components** display the result. They receive everything from the page, so they are easy to test.

### Sending a message

```mermaid
sequenceDiagram
  accTitle: Sending a message
  accDescr: The app route checks the request and the owner of the conversation, writes the author and the date itself, then saves the message once.
  actor U as User
  participant B as Browser
  participant R as App route
  participant A as leboncoin API
  U->>B: Press "Send"
  B->>B: Block a second press
  B->>R: The text, and whose page it is
  R->>R: Check origin, person, format and length
  R->>A: Read my conversations
  A-->>R: List
  R->>R: Is this conversation mine?
  R->>A: Save, with the author and date of the server
  A-->>R: Saved
  R-->>B: Message, without private data
  B-->>U: "Sent", and the list is up to date
```

### Receiving a message in real time

With a normal request, the browser asks and the server answers once. To receive a message that way, the page has to be loaded again.

I use **Server-Sent Events (SSE)**. The browser opens one request, and the server does not finish its answer: it keeps the connection open, and writes in it each time something changes.

```mermaid
sequenceDiagram
  accTitle: Receiving a message in real time
  accDescr: The browser of Jeremie keeps a connection open with the server. When Thibaut sends a message, the server saves it, reads the conversation again and sends it to Jeremie through this connection.
  participant T as Thibaut
  participant S as Next.js server
  participant A as Data
  participant J as Jeremie
  J->>S: Open the live updates
  S-->>J: The list and the open conversation
  Note over S,J: The connection stays open
  T->>S: Send "Still available?"
  S->>A: Save
  S->>A: Read again
  S-->>J: The new list and conversation
  Note over J: The message appears
```

**How the server knows that something is new.** The API of the exercise cannot announce a new message, so there are two ways:

- When a message is sent through the app, the server wakes the two people of the conversation at once. On my computer, the other person sees it in less than 0.2 second.
- The server also compares the data every 2 seconds. It covers what the first way misses: online, Vercel can run several servers, and the one that receives the message may not be the one that holds the connection.

**What happens when the connection stops.** The browser opens it again by itself. This is normal: Vercel limits the duration of an answer, so the server ends each one after 50 seconds. Each update holds the complete list and the complete open conversation, not only the last message. So there is nothing to catch up, and no message can be missed or shown twice.

**Why not a WebSocket?**

| | Server-Sent Events | WebSocket |
|---|---|---|
| Direction | From the server to the browser | Both |
| Connects again after a cut | The browser does it | To write and to test |
| What it needs | A normal Next.js route, without a library | Usually a library, and a server made for it |
| Useful for | Receiving messages | "Is typing", "online", games |

Here, sending already works with a normal request, which gives a clear answer: sent, not sent, or perhaps sent. Only receiving was missing, and SSE does exactly that.

**What the page does with an update**

- What you are writing stays in the field.
- If you are reading older messages, you stay there, and a button offers to go to the new one.
- A screen reader reads the new message aloud.
- In the list, the conversation goes to the top with "Nouveau message", until you open it. Your own messages are never marked.
- A hidden tab closes its connection, so that it costs nothing, and catches up when you come back.

**Its limit.** Each open page makes the server read the data every 2 seconds. This is fine for a test, not for millions of people. The next step is a service that announces the changes, such as Redis or the notifications of PostgreSQL. Only the server side would change: the browser would receive the same updates.

The code: [live-updates.ts](src/pages/api/live-updates.ts) on the server, [useLiveProps.ts](src/shared/useLiveProps.ts) in the browser, and [a test with two browsers](e2e/realTime.e2e.ts).

### When the API fails

A failure is a normal case here, not an exception. The important question is: **can trying again do harm?**

```mermaid
flowchart TD
  accTitle: When the API fails
  accDescr: A failed read is tried once more, then explained. A failed write is never repeated by the app. It says whether the message was certainly not sent or perhaps sent.
  fail["The API fails"] --> what{"Reading or writing?"}
  what -->|"Reading"| retry["Try once more<br/>3 seconds at most in total"]
  retry -->|"Works"| ok["The user sees nothing"]
  retry -->|"Fails"| page["Explain<br/>Offer to try again"]
  what -->|"Writing"| sure{"Certainly not saved?"}
  sure -->|"Yes"| notsent["Say 'not sent'<br/>Keep the text"]
  sure -->|"No idea"| maybe["Say 'perhaps sent'<br/>Offer to check first"]
  classDef good fill:#d6f0de,stroke:#1f7a43,color:#152233
  classDef careful fill:#fdebc8,stroke:#9a6200,color:#152233
  classDef bad fill:#fde2e0,stroke:#b3261e,color:#152233
  class ok good
  class maybe careful
  class page,notsent bad
```

A write is never repeated automatically, because the first one may have been saved: the other person would receive the message twice.

If only the messages fail to load, the list of conversations stays usable.

### What this architecture brings

| If this changes | You only touch |
|---|---|
| The API renames a field | `data`: the rules and the screens do not move |
| The design changes | `components` and the styles, as long as the rules stay the same |
| A service announces the changes | [changeSignal.ts](src/shared/changeSignal.ts) and the live updates route: the pages do not move |
| A new feature, such as offers | A new folder, without opening the others |

These rules are not only written here: **ESLint refuses an import that breaks them**, on my computer and on GitHub. The price is more files than a small app needs. I accept it, because the exercise asks for an app that can grow.

## My choices

The exercise is small, but it asks for an app that millions of people could use, on servers that sometimes crash. So I looked for the simple solution first, and then spent my time on what can go wrong.

| Question | My choice | Why |
|---|---|---|
| Pages Router or App Router? | Pages Router | It is the one of the starter project, and it does everything needed here |
| Where to load the data? | On the server | The token stays private and the first display is complete |
| A library for the data or the state? | None | React and Next.js are enough for three screens |
| How to write the styles? | Tailwind CSS | The browser only receives the styles in use, and the colours are in one place |
| Where does the online version keep its data? | In Supabase, without its library | It accepts normal web requests, so the time limit, the second try and the error messages are the same |
| How to receive messages? | Server-Sent Events | Receiving was the only part missing. [The comparison with a WebSocket](#receiving-a-message-in-real-time) |
| Who is logged in? | The person chosen on the welcome page, kept in a cookie | The exercise has users but no password. A cookie lets the server know who you are before it builds the page |
| A translation library? | None | Next.js handles the addresses. TypeScript refuses a language where a text is missing |
| Where to keep the comfort choices? | In a cookie | The server reads it, so the text never changes size while the page loads |
| Follow the sketches exactly? | On a phone, yes. On a computer, the two screens are side by side | You can change conversation without going back |
| The bright orange of leboncoin on buttons? | A darker one | White text on the bright one is hard to read |

## Safety

**The choice of a person is not a login.** There is no password in the exercise, so anyone can choose anyone, on purpose. Everything below works as it would with a real login, which would replace only the way to know who you are.

- **Identity:** the server decides who the author is and when the message was sent. It ignores these values if the browser sends them.
- **Access:** you can only read and write in your own conversations. For the others, the answer is "not found". Live updates follow the same rule.
- **Two tabs:** if you choose another person in a second tab, the first one can no longer write. A message is never sent in the name of someone else.
- **Other sites:** requests that come from another website are refused.
- **Content:** messages are limited to 2000 characters, and always displayed as text, never as HTML.
- **Answers of the API:** each one is checked before it is used. Wrong rows are hidden, and the user is told that something is missing.
- **Browser:** security headers, including a Content Security Policy, are sent with each page.
- **Private data:** personal pages are never cached, and the logs never contain a message, a name or a token.

## Speed

- The heaviest page needs 118 kB of compressed JavaScript, and 94 kB of it is React and Next.js themselves. The styles add 6 kB.
- Data that can load at the same time does.
- The list stays in place when you change conversation, with its scroll position.
- The app serves its own fonts, and uses no external script.
- The API can never make a page wait for more than about 3 seconds.

## Accessibility

- **Keyboard:** everything works without a mouse. A shortcut goes from the list to the open conversation.
- **Screen readers:** titles, labels, errors, search results, sent and received messages have a text or are announced.
- **Sight:** contrast follows WCAG AA. If the device asks for more contrast, the app gives it without any setting to find.
- **Small screens and large text:** nothing scrolls sideways at 320 px, even with the largest text.
- **Movement:** the loading bar stops moving when the device asks for less animation.

Automated tools find many problems, but not all. **I have not tested the app with a real screen reader yet**: it is the first thing I would do next.

## Tests and delivery

| Level | What it checks |
|---|---|
| 551 unit and integration tests, more than 99 % of the lines | Business rules, API calls, routes and pages, with a simulated network |
| 118 browser tests | The real build, in Chromium at the size of a computer and in WebKit, the engine of Safari, at the size of a phone. Some use two browsers at once, for real time |
| Accessibility tests with axe | Every screen, also with the largest text on a very small phone |

They focus on what would hurt users most: double sending, writing in someone else's conversation, losing a text, showing a token, missing a message.

GitHub Actions runs everything on every push:

```mermaid
flowchart LR
  accTitle: Checks on every push
  accDescr: Six checks run on every push. The browser tests use the build made just before. The merge gate passes only if all of them succeed.
  push(["Push"]) --> lint["Lint and types"]
  push --> unit["Unit tests"]
  push --> build["Build"]
  push --> packages["Package alerts"]
  push --> code["Code security"]
  build --> browser["Browser and<br/>accessibility tests"]
  lint --> gate{{"Merge gate"}}
  unit --> gate
  browser --> gate
  packages --> gate
  code --> gate
```

| Check | Command |
|---|---|
| Tests | `npm test`, or `npm run test:coverage` for the coverage |
| Lint and types | `npm run lint` and `npm run typecheck` |
| Production build | `npm run build` (stop `npm run dev` first: both use the same folder) |
| Browser and accessibility tests | `npm run test:e2e`, after a build. The first time, run `npx playwright install chromium webkit` |

The browser tests start their own servers and keep their data in memory, so they never change `src/server/db.json`.

## How I worked

I used an AI assistant, Claude Code, as a small team with a method, and its instructions are in this repository. I set the direction, chose between the options, approved the design and merged each change myself.

```mermaid
flowchart TD
  accTitle: How a change is made, with the agents and the skills
  accDescr: I ask for a change. The main session creates a branch and gives the work to three agents, one after the other: planner, developer and QA reviewer. If the review fails, the developer corrects, two times at most. The agents open the skills they need. Then the main session commits and pushes, GitHub runs its checks, and I decide to merge.
  subgraph start["1. The request"]
    direction LR
    me(["Me<br/>ask for a change"]) --> main["Main session<br/>creates a branch"]
  end
  subgraph team["2. Three agents, one after the other"]
    direction LR
    planner["planner<br/>writes the plan<br/>cannot change files"] --> developer["developer<br/>writes code and tests<br/>does not commit"]
    developer --> qa["qa-reviewer<br/>checks everything<br/>says PASS or FAIL"]
    qa -.->|"FAIL: 2 rounds at most"| developer
  end
  subgraph guides["Four skills, opened when needed"]
    direction LR
    next["nextjs-<br/>best-practices"] ~~~ design["frontend-<br/>design"] ~~~ apis["api-data-<br/>integration"] ~~~ testing["testing-<br/>code-review"]
  end
  subgraph delivery["3. The delivery"]
    direction LR
    push["Main session<br/>commits and pushes"] --> checks["GitHub<br/>runs its checks"] --> merge(["Me<br/>read and merge"])
  end
  start --> team
  start ~~~ guides
  guides -.-> team
  team -->|"PASS"| delivery
  classDef person fill:#fdebc8,stroke:#9a6200,color:#152233
  classDef agent fill:#d8e8fb,stroke:#1f5fa8,color:#152233
  classDef skill fill:#d6f0de,stroke:#1f7a43,color:#152233
  class me,merge person
  class planner,developer,qa agent
  class next,design,apis,testing skill
```

**An agent is a role.** It does not see my conversation with the main session: it receives the request, the plan and the rules, and has only the tools of its job. The reviewer did not write the code, so it does not trust it: it reads the changes and runs the checks itself.

**A skill is a guide.** It holds the rules of this project on one subject. An agent opens it only when the task needs it.

| Skill | What it teaches | planner | developer | qa-reviewer |
|---|---|---|---|---|
| [nextjs-best-practices](.claude/skills/nextjs-best-practices/SKILL.md) | Pages, server or browser, organisation of the code | If needed | If needed | If needed |
| [frontend-design](.claude/skills/frontend-design/SKILL.md) | Colours, layout, accessibility | If needed | If needed | If needed |
| [api-data-integration](.claude/skills/api-data-integration/SKILL.md) | How the API really behaves, errors | If needed | If needed | If needed |
| [testing-code-review](.claude/skills/testing-code-review/SKILL.md) | Tests, checks, how serious a problem is | No | For the tests | Always |

| File | Its role |
|---|---|
| [AGENTS.md](AGENTS.md) | The rules that everyone follows: structure, style, security |
| [CLAUDE.md](CLAUDE.md) | The order of the steps, and what is forbidden without my approval, such as merging |
| [.claude/agents](.claude/agents) | The three roles |
| [.claude/skills](.claude/skills) | The four guides |

**I adapted the method on the way.** The three agents built the structure and the main features. This was slow, so for the redesign, the English version and the GitHub checks the main session wrote the code, and I kept one agent: the reviewer, for an independent look. For example, it found that the comfort menu could block the page when a phone was turned. It is fixed, and a test now covers it.

## Settings

- `API_URL`: the address of the API, `http://localhost:3005` by default. Copy `.env.example` to `.env.local` to change it.
- `SUPABASE_URL` and `SUPABASE_SECRET_KEY`: use Supabase instead of that API. Both are needed. The key stays on the server: never commit it, and never start its name with `NEXT_PUBLIC_`.

**To prepare Supabase**

1. Run [schema.sql](supabase/schema.sql) in the SQL editor of a new project.
2. Import the three CSV files of the [supabase](supabase) folder into their tables, in this order: `users`, `conversations`, `messages`.
3. Add the two settings where the app runs, for example in the environment variables of Vercel, and deploy again.

I corrected two values of the sample data. In the conversation with Patrick, the message was signed by Jeremie. In the conversation with Jeremie, the date was older than the last message.

## Changes to the mock API

I made two small corrections in `src/server/middleware/conversations.js`:

- a new conversation appears at once, without restarting the server;
- the date of a conversation follows its last message, whose author is given too (`lastMessageAuthorId`).

I also added Camille to `src/server/db.json`. With an API that does not have these corrections, the app still works, but new conversations can stay invisible, dates in the list can be old, and "Nouveau message" does not appear.

## With more time

1. Tests with a screen reader, on real phones.
2. Real authentication, and a limit on the number of requests.
3. Unread messages kept in the database. Today, "Nouveau message" only knows what arrived since you opened the app.
4. Pagination of conversations and messages, with a change to the API. Until then, Supabase returns the 1000 most recent ones.
5. Error monitoring, to know about a crash before the users report it.

---

## Original exercise

<details>
<summary>Click to read the text of the exercise</summary>

# Context :

At leboncoin, our users can share messages about a transaction, or ask for informations about any products.

Your job is to create the interface to consult those messages.
The interface needs to work on both desktop & mobile devices.

In addition to your code, a README explaining your thought process and your choices would be appreciated.

# Exercise :

- Display a list of all the conversations
- Allow the user to select a conversation
  - Inside the conversation, there is a list of all the messages between these two users.
  - As a user, you can type and send new messages in this conversation

**As your application can be used by millions of users, make sure to provide some robust safety guards.**

### Sketches :

Obvisouly, it is up to you to make something nice and pretty, you are free to design it the way you like. The sketches are here to give you an idea on how it should look.

<details>
  <summary>Click to see the sketches</summary>
  
Mobile list :

![](./sketches/list-mobile.jpg)

Desktop list :

![](./sketches/list-desktop.jpg)

Mobile conversation :

![](./sketches/conv-mobile.jpg)

Desktop conversation :

![](./sketches/conv-desktop.jpg)

</details>

### API :

You can find the API swagger file in `docs/api-swagger.yaml`.

For a better readibility, you can view it on [https://leboncoin.tech/frontend-technical-test/](https://leboncoin.tech/frontend-technical-test/).

---

## Bonus 1 :

We provide some conversation samples, but can you improve the app so the user can now create new conversations ?

## Bonus 2 :

Our infrastructure is a bit shaky.. Sometimes the servers are crashing. “It’s not you, it’s me”, but maybe you can display something nice to warn the user and handle it gracefully.

## Do you want to make the app even better ?

Feel free to make as many improvements as you like.
We love creativity and technical challenges.

If you are out of ideas, here are some thoughts :

- As we want to reach our users anywhere, we need to make sure the app is performing well. What can you do to make it really fast ?

- Our goal is to support everybody in the country, including people with disabilities. As a good citizen and a good developer, can you make sure the app is accessible for everyone ?

- We all love to relax after a hard day’s work. It would be a shame if we didn’t feel confident enough about the upcoming automatic deployment. Are you sure everything has been tested thoroughly ?

</details>
