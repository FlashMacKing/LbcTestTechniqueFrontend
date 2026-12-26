# leboncoin messages

[![Quality checks](https://github.com/FlashMacKing/LbcTestTechniqueFrontend/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/FlashMacKing/LbcTestTechniqueFrontend/actions/workflows/test.yml)

My answer to the leboncoin frontend test: read your conversations and send messages, on a computer or a phone, even when the servers crash.

![The app on a computer: the list of conversations on the left, the open conversation with Jeremie on the right, with quick replies above the message field](./docs/screenshots/computer.webp)

| The list | A conversation | When sending fails | Reading comfort |
|---|---|---|---|
| <img src="./docs/screenshots/phone-list.webp" alt="The list of conversations on a phone" width="200"> | <img src="./docs/screenshots/phone-conversation.webp" alt="A conversation on a phone" width="200"> | <img src="./docs/screenshots/phone-failure.webp" alt="An error above the message field. The text is still in the field, and the button offers to try again" width="200"> | <img src="./docs/screenshots/phone-comfort.webp" alt="The comfort menu, with the large text size chosen" width="200"> |

*These screenshots show example messages.*

**Contents:** [Run it](#run-it) · [What was asked](#what-was-asked) · [What I added](#what-i-added) · [How it works](#how-it-works) · [My choices](#my-choices) · [Safety](#safety) · [Speed](#speed) · [Accessibility](#accessibility) · [Tests](#tests-and-delivery) · [How I worked](#how-i-worked) · [Limitations](#limitations) · [Original exercise](#original-exercise)

## Run it

You need Node 20.9 or later (the project uses version 22).

```bash
npm ci
npm run start-server   # mock API, port 3005
npm run dev            # app, port 3000, in a second terminal
```

Open http://localhost:3000. The app follows the language of your browser, French or English.

**A tour in three minutes**

1. Open a conversation, then send a message.
2. Stop the mock API and send another one. The app says that it was not sent, and keeps your text.
3. Start the mock API again and press the button once more. The message is sent, once.
4. Press **+** and choose **Camille**, the only person you have no conversation with.
5. Try the **Aa** button, the other language, and the keyboard alone.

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
| **Comfort menu** ("Aa"): text size, easier font, more space | People with low vision or dyslexia can adapt the app without looking for the settings of their device |
| **Listen**: reads a conversation aloud | For those who read with difficulty. It only uses a French voice installed on the device, so that private messages are not sent to a voice service |
| **Quick replies** | "Still available" in one press. They fill the field and never send by themselves |
| **Search by name** | "elo" finds Élodie, with or without the accent |
| **French and English** | The choice is remembered, and changing it keeps the message being written |
| **A lost message comes back** | If sending fails after you left the conversation, a notice brings you back to your text |
| **Look of leboncoin** | Colours, shapes and font of Spark, its open-source design system |

## How it works

### The big picture

The browser never talks to the leboncoin API. The Next.js server stands between the two.

```mermaid
flowchart LR
  accTitle: The big picture
  accDescr: The browser asks the Next.js server for pages and sends it messages. Only the Next.js server calls the leboncoin API.
  user(["User"]) --> ui["Browser<br/>pages and components"]
  subgraph server["Next.js server"]
    pages["Pages<br/>load the data"]
    routes["API routes<br/>check each write"]
    client["API client<br/>time limit, checks"]
    pages --> client
    routes --> client
  end
  ui -->|"open a page"| pages
  ui -->|"send a message"| routes
  client --> api[("leboncoin API<br/>JSON Server")]
```

There are three reasons:

- The API returns a private `token` for each user. It must never reach the browser.
- The API does not check who reads or writes, so the app does it.
- The page arrives complete, without waiting for JavaScript.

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
  B->>R: Text only
  R->>R: Check origin, format and length
  R->>A: Read my conversations
  A-->>R: List
  R->>R: Is this conversation mine?
  R->>A: Save, with the author and date of the server
  A-->>R: Saved
  R-->>B: Message, without private data
  B-->>U: "Sent", and the list is up to date
```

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

### The code

The code is organised by feature: `conversations`, `messages` and `users`. In each one, the business rules, the API calls and the components are separate.

```mermaid
flowchart LR
  accTitle: The code
  accDescr: Pages combine the features. In a feature, components and data use the domain. Pages and features can use the shared code.
  pages["pages<br/>load the data<br/>combine the features"]
  subgraph feature["In each feature"]
    components["components<br/>what people see"]
    data["data<br/>API calls"]
    domain["domain<br/>business rules"]
    components --> domain
    data --> domain
  end
  shared["shared<br/>API client, dates<br/>translations, basic components"]
  pages --> components
  pages --> data
  domain ~~~ shared
  feature --> shared
```

A component never calls the API, and a feature never imports another one. ESLint refuses the imports that break these rules, so they last longer than my good intentions.

## My choices

The exercise is small, but it asks for an app that millions of people could use, on servers that sometimes crash. So I looked for the simple solution first, and then spent my time on what can go wrong.

| Question | My choice | Why |
|---|---|---|
| Pages Router or App Router? | Pages Router | It is the one of the starter project, and it does everything needed here |
| Where to load the data? | On the server | The token stays private and the first display is complete |
| A library for the data or the state? | None | React and Next.js are enough for three screens |
| How to write the styles? | Tailwind CSS | The browser only receives the styles in use, and the colours are in one place |
| A translation library? | None | Next.js handles the addresses. TypeScript refuses a language where a text is missing |
| Where to keep the comfort choices? | In a cookie | The server reads it, so the text never changes size while the page loads |
| Follow the sketches exactly? | On a phone, yes. On a computer, the two screens are side by side | You can change conversation without going back |
| The bright orange of leboncoin on buttons? | A darker one | White text on the bright one is hard to read |

## Safety

- **Identity:** the server decides who the author is and when the message was sent. It ignores these values if the browser sends them.
- **Access:** you can only read and write in your own conversations. For the others, the answer is "not found".
- **Other sites:** requests that come from another website are refused.
- **Content:** messages are limited to 2000 characters, and always displayed as text, never as HTML.
- **Answers of the API:** each one is checked before it is used. Wrong rows are hidden, and the user is told that something is missing.
- **Browser:** security headers, including a Content Security Policy, are sent with each page.
- **Private data:** personal pages are never cached, and the logs never contain a message, a name or a token.

## Speed

- The heaviest page needs 117 kB of compressed JavaScript, and 94 kB of it is React and Next.js themselves. The styles add 6 kB.
- Data that can load at the same time does.
- The list stays in place when you change conversation, with its scroll position.
- The app serves its own fonts, and uses no external script.
- The API can never make a page wait for more than about 3 seconds.

## Accessibility

- **Keyboard:** everything works without a mouse. A shortcut goes from the list to the open conversation.
- **Screen readers:** titles, labels, errors, search results and sent messages have a text or are announced.
- **Sight:** contrast follows WCAG AA. If the device asks for more contrast, the app gives it without any setting to find.
- **Small screens and large text:** nothing scrolls sideways at 320 px, even with the largest text.
- **Movement:** the loading bar stops moving when the device asks for less animation.

Automated tools find many problems, but not all. **I have not tested the app with a real screen reader yet**: it is the first thing I would do next.

## Tests and delivery

| Level | What it checks |
|---|---|
| 439 unit and integration tests, more than 99 % of the lines | Business rules, API calls, routes and pages, with a simulated network |
| 74 browser tests | The real build, in Chromium at the size of a computer and in WebKit, the engine of Safari, at the size of a phone |
| Accessibility tests with axe | Every screen, also with the largest text on a very small phone |

They focus on what would hurt users most: double sending, writing in someone else's conversation, losing a text, showing a token.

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

I used an AI assistant, Claude Code, and its instructions are in this repository (`CLAUDE.md`, `AGENTS.md` and `.claude/`). I set the direction, chose between the options, approved the design and merged each change myself.

Each change had its own branch and pull request. For the main features, a separate review looked for defects before the push. One of them found that the comfort menu could block the page when a phone was turned. It is fixed, and a test now covers it.

## Settings

- `API_URL`: the address of the API, `http://localhost:3005` by default. Copy `.env.example` to `.env.local` to change it.
- The logged-in user: change the id in `src/features/users/domain/getLoggedUserId.ts` to use the app as someone else.

## Changes to the mock API

I made two small corrections in `src/server/middleware/conversations.js`:

- a new conversation appears at once, without restarting the server;
- the date of a conversation follows its last message.

I also added Camille to `src/server/db.json`. With an API that does not have these corrections, the app still works, but new conversations can stay invisible and dates in the list can be old.

## Limitations

- There is no real login. The user is written in the code, as in the original project.
- New messages from the other person do not arrive by themselves: you have to reload the page.
- If the same conversation is created twice at exactly the same moment, two can exist. Only the API can prevent this.
- The API has no pagination, so a very long list is loaded in one go.
- There is no limit on how many messages someone can send in a minute.
- Without JavaScript, you can read but not write.
- The messages themselves are not translated.
- The language is only chosen automatically on the home page. A direct link to a conversation opens in the language of its address.
- If the API fails at the very moment you change the language, the message you were writing is lost.

## With more time

1. Tests with a screen reader, on real phones.
2. Real authentication, and a limit on the number of requests.
3. New messages in real time.
4. Pagination of conversations and messages, with a change to the API.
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
