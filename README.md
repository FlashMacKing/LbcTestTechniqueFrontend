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

---

# My solution

Everything above is the original exercise. This part explains what I built, how to run it, and why I made these choices.

## What you can do

- See all your conversations, the most recent first.
- Open a conversation and read its messages.
- Send a message.
- Start a new conversation (bonus 1). Try it with **Camille**, the sample user you have no conversation with yet. For the other people, the app opens the conversation that already exists.
- Understand what happens when the servers crash, and try again (bonus 2).
- Find a person by name, listen to a conversation, and use quick replies, which you can read again before sending.
- Use the app in French or in English.
- Make the app more comfortable with the **Aa** button: text size, an easier font, more space, quick replies or not.

On a computer or a tablet, the list is on the left and the conversation is on the right. On a phone, each one has its own screen.

## Run it

You need Node 20.9 or later (the project uses version 22).

```bash
npm ci
npm run start-server   # mock API, port 3005
npm run dev            # app, port 3000, in a second terminal
```

Then open http://localhost:3000.

| Check | Command |
|---|---|
| Tests | `npm test`, or `npm run test:coverage` for the coverage |
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Production build | `npm run build` (stop `npm run dev` first: both use the same folder) |
| Browser and accessibility tests | `npm run test:e2e`, after a production build. The first time, run `npx playwright install chromium webkit` |

The browser tests start their own servers and keep their data in memory, so they never change `src/server/db.json`.

GitHub Actions runs all these checks on every push, plus two security checks: known alerts, high or critical, in the packages of the app, and unsafe code (CodeQL). The last job, **Merge gate**, passes only if all the others do.

**Settings**

- `API_URL`: the address of the API, `http://localhost:3005` by default. Copy `.env.example` to `.env.local` to change it.
- The logged-in user: change the id in `src/features/users/domain/getLoggedUserId.ts` to use the app as someone else.

The mock API saves what you send in `src/server/db.json`. To start again with the original data, run `git restore src/server/db.json`.

## How I thought about it

The exercise is small, but it asks for an app that millions of people could use, on servers that sometimes crash. So I looked for the simple solution first, and then spent my time on what can go wrong.

**The browser never talks to the API directly.** Pages load their data on the server, and messages are sent through two small routes of the app. There are three reasons:

- the API returns a private `token` for each user, and it must never reach the browser;
- the API does not check who reads or writes, so the app does it;
- the first page arrives complete, without waiting for JavaScript.

**A failure is a normal case.**

- A read is tried a second time after a short pause, but the user never waits more than 3 seconds for the API to answer.
- A message is never sent a second time automatically, because this could create a duplicate.
- When sending fails, the text stays in the field. If you had already opened another page of the app, a notice brings you back to it.
- Sometimes the app cannot know if the message was saved, for example when the answer never comes. It says so, and offers to check the conversation. It does not pretend that the message was lost.
- If only the messages fail to load, the list stays usable.

**The code is organised by feature** (`conversations`, `messages`, `users`). In each one, the business rules, the API calls and the components are separate. ESLint checks these limits.

**The design follows leboncoin.** The colours, the shapes and the main font come from Spark, its open-source design system. I made the orange of the buttons darker, because white text on the bright one is hard to read.

**The app speaks French and English.** French is at `/` and English at `/en`. The first visit follows the language of the browser. The link in the header changes it, keeps the message being written, and the app remembers the choice. All the texts are in `src/shared/i18n`: TypeScript refuses a language where one is missing. Next.js already handles the addresses, so I did not add a library. The messages themselves are not translated.

**There are few dependencies.** The only library I added is Tailwind CSS, for the styles. React and Next.js were enough for the data and the state.

## Safety

- The server decides who the author is and when the message was sent. It ignores these values if the browser sends them.
- You can only read and write in your own conversations. For the others, the answer is "not found".
- Requests that come from another website are refused.
- Messages are limited to 2000 characters, and are always displayed as text, never as HTML.
- Every answer of the API is checked before it is used. Wrong rows are hidden, and the user is told when messages or conversations are missing.
- Security headers, including a Content Security Policy, are sent with each page.
- The logs never contain a message, a name or a token.

## Speed and accessibility

- Data that can load at the same time does. The app serves its own fonts, and uses no external script.
- The list stays in place when you change conversation, with its scroll position.
- The app can be used with the keyboard only. A shortcut goes from the list to the open conversation.
- The comfort choices are kept in a cookie, so the page has the right text size from the first display. The cookie holds nothing else.
- When a device asks for more contrast, the app gives it without any setting to find.
- A conversation is only read aloud by a French voice installed on the device, because some other voices send the text to a server. Without such a voice, the button does not appear.
- Titles, labels, errors and sent messages are written for screen readers. I have not tested the app with a real screen reader yet.

## Tests

The automated tests cover the business rules, the API calls, the two routes and the pages, with a simulated network. They focus on what would hurt users most: double sending, writing in someone else's conversation, losing a text, showing a token.

A few tests also run in real browsers, against the production build: Chromium at the size of a computer, and WebKit, the engine of Safari, at the size of a phone. They read a conversation, send a message, start a conversation, change the language, make the API fail, and use the app with the keyboard only. They also look for accessibility problems on each screen with axe, including with the largest text on a very small phone. It finds many problems, but not all: it does not replace a test with a screen reader.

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
- The language is only chosen automatically on the home page. A direct link to a conversation opens in the language of its address.
- If the API fails at the very moment you change the language, the message you were writing is lost.

## With more time

1. Real authentication, and a limit on the number of requests.
2. New messages in real time.
3. Pagination of conversations and messages, with a change to the API.
4. Tests with a screen reader, on real phones.
5. Error monitoring, to know about a crash before the users report it.
