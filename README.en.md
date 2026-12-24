# Gin Rummy Playroom v1.1.0

[日本語](README.md) · [Meet the cast (Japanese)](CHARACTER_SHEETS.md)

> **Sota** “Four more points. Take my seat?”  
> **Yukino** “Leaving the last four to someone else?”

Sota leads 96–31. He’s just picked up the ace of clubs from Yukino’s discard pile. Now you have his eleven cards, and the next move is yours.

![Sota hands you his cards in Four to Go, shown in Japanese](docs/images/stand-in.png)

## Play online or offline

Open [the game on GitHub Pages](https://cityedge.github.io/gin-rummy-playroom/), or download the [**v1.1.0 ZIP**](https://github.com/cityedge/gin-rummy-playroom/releases/download/v1.1.0/gin-rummy-playroom-v1.1.0.zip). Earlier versions are available under [Releases](https://github.com/cityedge/gin-rummy-playroom/releases). Extract the archive and open **`index.html`** in a browser. It opens the bundled **`dist/gin_rummy.html`** when launched locally. Select **EN** to switch to English.

To download just one file, visit [gin_rummy.html](dist/gin_rummy.html) and choose **Download raw file**.

The game is self-contained. You can play without a server, installation, internet connection or AI service.

Open **Play guide** before choosing a seat, or tap a request’s underlined goal to check its conditions without accepting it. The book icon opens the guide during play on small screens. The game pauses while you read.

| In the lounge | What to play |
| --- | --- |
| Chalkboard on the right | Open the **Free Table** for lessons, random matches and impromptu requests. |
| Four opponents | Choose **Play** for a match to 100. |
| Three requests | Choose **Take the seat** to step into a game in progress. |
| Notice on the left | Open **Club League** to compete as yourself against all 32 regulars. Start in 33rd place and choose one of three nearby rivals each week. |

Only league games affect your standing. After your match, 30 regulars play 15 more matches and one sits out. Recent results carry more weight. Take first place and see how long you can defend it. Pause a match and return to the notice to resume.

## Free Table

- **Learn to play** with Sota and Yukino. Choose **Start here** to see how to count a ten-card hand, or pick any of six lessons. Follow the notes and live deadwood total at the table. Use **Basics** to review the example and the labeled buttons to reveal hands and scores at your own pace. In lesson 4, rewind the same hand to compare knocking with waiting.
- **Random match** pairs you with one of the 32 regulars for a single round or a race to 100. Play a fresh deal against the same opponent or switch to someone else.
- **Impromptu stand-in** offers a hand from a newly simulated game between two regulars. Review the goal before accepting or draw another. Compare your first discard and result with the client’s, then retry from the same position.

Your time here leaves results, collections, standings, play style and future dialogue unchanged. Leaving the table discards the session. Any paused league match remains available from the standings notice.

## Your turn

1. Take the opening face-up card or pass. If both players pass, the non-dealer draws from the stock. On a regular turn, draw from the stock or the top of the discard pile.
2. With eleven cards, select a discard. **Press the same card again to discard and play on.** You cannot immediately discard the card you just took from the discard pile.
3. Make groups of three or four cards of a rank, or runs of at least three consecutive cards in one suit. Each card can belong to just one group or run. The unmatched cards are your *deadwood*. Aces are low and worth one, face cards count ten, and number cards count their value.
4. With at most ten deadwood points after your chosen discard, press **Knock** instead of pressing the card again. With zero, declare **Gin**. Follow the prompts on the table to advance through scoring.

After a knock, your opponent can lay off cards on your melds. A lower deadwood total wins the difference. If your opponent ties or beats your total, they also get a 25-point undercut bonus. Gin prevents layoffs and scores 25 plus your opponent’s deadwood.

## Come back for a rematch

Open **Records** in the lounge to compare your play with all 32 regulars. The style map shows how often you take the discard and how often you immediately discard a card drawn from the stock. Larger circles mean more frequent knocks when eligible, including gin. Select a circle to see the player's win rate. Your gold dot draws on regular and league play and stays dashed until your first knock opportunity. Stand-in requests are excluded. **Reset records** lets you clear the league, your tendencies, or all three modes after confirmation.

- Open a name to read a character sheet. The profiles combine fiction with playing habits measured over 19,767 completed AI matches. The characters remember past results through locally selected dialogue.
- Discover all 32 opponents and 48 requests in the club. Select a portrait in the room or a revealed card in either list to review the details and your record. Choose **Rematch** for a fresh deal or **Try again** to retry a request from the same position. Wins and cleared requests earn a gold frame and a personal best.
- Hints are free and repeatable. A client suggests what they would do, even if their usual style might cost you the objective.
- Progress is saved in your browser. Open the same file in the same browser and location. Renaming or moving a file, switching browsers or clearing site data can make records unavailable. The club saves records, while the league also saves matches in progress.

## Development

Each release ZIP contains the same files as the public repository for that version. Clone your fork or extract a release. With Node.js 22 or later, run `npm ci`, then `npm test`. Run `npm start` to serve the source during development and `npm run build` to refresh the offline game. Run `npm run release` to build the ZIP and both manual upload batches. See the [developer guide](docs/DEVELOPMENT.md) and [publishing instructions](docs/PUBLISH.md) in Japanese.

[MIT License](LICENSE) © 2026 cityedge. The standalone HTML file includes the full license.
