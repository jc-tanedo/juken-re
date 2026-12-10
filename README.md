<h1 align="center" style="font-size: 42px; font-weight: bolder;">
  <a href="https://github.com/jc-tanedo/juken-re">
    <img src="https://user-images.githubusercontent.com/2817993/81977026-18fd3500-9632-11ea-9145-07634e3544c1.png" alt="juken-re" width="200">
  </a>
  <div>
    juken-re
  </div>
</h1>

<h3 align="center">WaniKani reviews on newer Android versions</h3>
<p align="center">Sail through your reviews without typing. Just recall, reveal and swipe.</p>

<p align="center">
  <a href="#introduction">Introduction</a> •
  <a href="#platforms">Platforms</a> •
  <a href="#contributors-">Contributors</a> •
  <a href="#feature-requests">Feedback</a> •
  <a href="#further-contact">Contact</a>
</p>

<p align="center">
  <img src="docs/images/material3-review-demo.gif" width="260" alt="Material 3 Expressive demo showing a review prompt, its revealed answer, and the next card after marking it correct">
</p>

## Introduction

juken-re is a fork of [Juken](https://github.com/oguzgelal/juken) that updates the app for newer Android versions. The `android-17-support` branch targets Android 17 (API 37) and builds installable test APKs for compatibility testing.

juken-re is a minimalistic review app for [WaniKani](https://www.wanikani.com/) optimized for speed. It eliminates the need for typing; you just have to recall, reveal the answer and submit by swiping left or right.

Juken was inspired by the popular flashcard app [Anki](https://ankiweb.net/) in the sense that it allows revealing the answers instead of having to typing it out, and it features Tinder-like swipe gestures to effectively submit your answers. Just login with your WaniKani Personal Access Token and start swiping.

### User Interface

Cards are fairly simple; they show the Japanese characters and the question text under it. The characters are color coded in WaniKani color scheme; purple for vocabulary and kana-only vocabulary, pink for kanji, and light blue for radicals (using dynamic WaniKani SVGs with bundled PNG fallback). After you recall, simply use the `Reveal` button to reveal the answer. It's a press & hold interaction to avoid accidental touches. On the web (desktop), you can reveal the answer using the space bar as well. Once revealed, the answer will be displayed under the characters along with optional **Listen** audio playback and **Item info** details: if you got the answer right, swipe **right**, if you got it wrong, swipe **left** (or tap **Undo** within 3 seconds of a manual swipe to revert an accidental slip). On desktop (web), you can use the arrow keys instead of swiping. That's all there is to it.

The Material 3 Expressive design uses tonal surface ramps in light and dark mode, pill-to-squircle shape-morphing controls, segmented settings groups, outlined inputs, and separate accessible colors for radicals, kanji, and vocabulary.

### WaniKani Modernization Highlights

- **WaniKani API v2 & Local Cache:** Sends `Wanikani-Revision: 20170710`, handles HTTP `429` rate limits (`RateLimit-Reset`), syncs subjects, Spaced Repetition Systems (`/v2/spaced_repetition_systems`), review statistics, and study materials incrementally via `updated_after`, and reports accurate server-returned SRS stage transitions (Apprentice / Guru / Master / Enlightened / Burned).
- **Modern Subject & Quiz Parity:** Supports `kana_vocabulary` meaning-only items, dynamic SVG radical rendering, Kanji reading-type prompts (*On'yomi* / *Kun'yomi* / *Nanori*), and voice-mode guidance when speaking a valid but unrequested kanji reading type.
- **Audio, Notes, Synonyms & Item Info:** Tap **Listen** (or enable **Autoplay Audio** in Review settings — automatically paused when voice capture is active) powered by `expo-audio`, and inspect or edit user synonyms, meaning/reading notes, context sentences, hints, and radical/kanji components inside **Item info**.
- **Account Sync, Forecast & Queue Ergonomics:** Syncs initial defaults from `/v2/user` preferences, displays a **Vacation Mode** banner when active, shows an hourly **Review forecast** on the cleared deck, supports **Apprentice First** and **Leech First** review ordering, **10-item** or **Unfinished Pairs** Wrap-Up modes, and 3-second manual **Undo**.
- **Lessons & Extra Study:** Dedicated **Lessons** tab (**Today's Lessons** batch size, type interleaving, **Advanced Lesson Picker**, study cards + quiz unlocking via `PUT /v2/assignments/:id/start`) and **Extra Study** tab (**Recent Mistakes**, **Recent Lessons**, **Critical Condition**, **Burned Items**) with zero SRS impact.

<img src="docs/images/material3-review-dark.png" width="260" alt="juken-re review card and session progress in dark mode">

### Foldable & Unfolded Interface

On unfolded foldables, tablets, and desktop screens, juken-re switches to an adaptive dual-pane layout powered by Jetpack WindowManager (`JukenFold`):

- **Adaptive Navigation & Hinge-Aware Panes:** Moves navigation to a Material 3 Navigation Rail (`Reviews`, `Lessons`, `Extra Study`), splits the review deck and live **Study Companion** across any vertical fold or hinge (with configurable **Unfolded Card Side**), and switches to top/bottom **Tabletop Mode** when half-folded horizontally.
- **Live Study Companion & Quick Controls:** Shows the answer, pronunciation chips, mnemonics, and **Item info** beside the card—softly blurred before reveal with a smooth crossfade—paired with external **Reveal** / **Missed** & **Correct** controls (`Swipe & Buttons`, `Swipe Only`, or `Buttons Only`).

<p align="center">
  <img src="docs/images/unfolded-review-demo.gif" width="640" alt="Unfolded dual-pane review demo showing the Navigation Rail, blurred Study Companion crossfade on reveal, and card progression">
</p>

<table>
  <tr>
    <td align="center">
      <img src="docs/images/unfolded-review-dark.png" width="420" alt="Unfolded dual-pane review in dark mode with revealed Study Companion mnemonic and answer controls"><br />
      <sub><b>Dark mode</b> · Revealed Study Companion &amp; answer controls</sub>
    </td>
    <td align="center">
      <img src="docs/images/unfolded-review-light.png" width="420" alt="Unfolded dual-pane review in light mode with blurred Study Companion before reveal"><br />
      <sub><b>Light mode</b> · Pre-reveal blurred Study Companion</sub>
    </td>
  </tr>
</table>

As for the review stats below the cards; the top and bottom rows show **completed** review and card data respectively. A "card" represents a question, every single question asked in a review session comes in a card, it's basically a *review / review type* pair. (ie. for one vocab or kanji review, there are two cards - reading and meaning, for one radical or kana vocabulary review there is one card - meaning).

The bars displays the percentage of the **completed** correct / incorrect reviews / cards respectively. A card is completed when you get it right, and a review is completed when you get all the cards for a review right. If you get a card wrong, it'll be requeued and asked again, and it won't be included in the percentage until you get it right. Same goes for reviews. Once you get a card / review right, it will be count as correct if you didn't submit an incorrect answer for it previously, otherwise, it'll be count as incorrect. (The number of incorrect answers you've submitted for a card / review isn't reflected on the bar - as it'll just count as one wrong answer - but it'll be submitted to WaniKani).

The `X of Y` displays show the number of items you have *completed* (`X`), and the number of items you have available in total (`Y`). The `Y` of the top bar shows how many reviews you have in that session, and the `Y` of the bottom bar shows how many cards you have in total (ie. how many questions you'll be answering). The `X` of the top bar is the number of reviews you have completed, and its superscript shows the number of half finished reviews, that is, the number of reviews that are not completed but has one completed part. It could also be thought as the number of reviews that'll lost if you close the app mid-session. The `X` at the bottom bar shows the number of cards you have completed.

### Personal Access Token

To log in with your WaniKani account, you'll need to obtain a personal access token. Here's how you can get one:

1. Login to [https://wanikani.com](https://wanikani.com)
2. Click on your avatar on the top right corner, select `API Tokens` under `Settings` from the dropdown
3. Under `Personal Access Tokens` section, click `Generate a new token` button down below
4. Write a descriptive text in the `What is this token for?` input (for example, "juken-re")
5. Check the following boxes:
    - **Recommended (full features):** Check `reviews:create`, `assignments:start` (to unlock Lessons), and `study_materials:create` + `study_materials:update` (to save custom synonyms and notes).
    - **Reviews only:** Check `reviews:create` (Lessons unlock and note/synonym editing will show a clear permission notice instead).
6. Click `Generate Token`
7. You can log in with the code generated and listed under the `Token` column next to the item you've just created. Enjoy ☺

## Platforms

Juken is a cross-platform application, available natively on mobile platforms and for the web. It's built with [React Native](https://reactnative.dev/), and uses [react-native-web](https://github.com/necolas/react-native-web) for web support. There are a few different ways you can use Juken, you can find some details and links below. Note that Web version receive updates / bug fixes more frequently and earlier than the native iOS and Android counterparts due to the review processes of the app stores.

### iOS

<a href="https://apps.apple.com/ca/app/juken/id1513428918" target="_new">
  <img src="https://user-images.githubusercontent.com/2817993/82145767-ea11d980-9852-11ea-8880-704240dcbeae.png" height="40" alt="Juken App Store">
</a>

### Android

[Install juken-re with Obtainium][obtainium] to track updates to the signed Android release.

[obtainium]: https://apps.obtainium.imranr.dev/redirect?r=obtainium%3A%2F%2Fapp%2F%257B%2522id%2522%253A%2522com.wk.wanianki%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fgithub.com%252Fjc-tanedo%252Fjuken-re%2522%252C%2522author%2522%253A%2522jc-tanedo%2522%252C%2522name%2522%253A%2522juken-re%2522%252C%2522additionalSettings%2522%253A%2522%257B%255C%2522apkFilterRegEx%255C%2522%253A%255C%2522%2528%255E%257C%252F%2529juken-re-%255B0-9%255D%252B%255B.%255D%255B0-9%255D%252B%255B.%255D%255B0-9%255D%252B-android-arm64%255B.%255Dapk%2524%255C%2522%252C%255C%2522autoApkFilterByArch%255C%2522%253Afalse%257D%2522%257D

The fork targets Android 17 (API 37) with a minimum of Android 7.0 (API 24). Download the latest signed `arm64-v8a` APK directly from [GitHub Releases](https://github.com/jc-tanedo/juken-re/releases/latest), or grab an unreleased development build from the [Android test APK workflow](https://github.com/jc-tanedo/juken-re/actions/workflows/android-apk.yml) (**Artifacts**).

On the `feature/android-voice-mode` branch, the test artifact is named `juken-voice-mode-test-apk`. Open **Try the demo** to test it with sample cards. Tap **Start voice mode** below the card, then say an English meaning or Japanese reading. Tap **Retry** within three seconds to discard a proposed miss, or say “Juken pass” (じゅけんパス) to count a miss and see the answer. If Japanese dictation returns an ambiguous kanji, Juken asks again and offers manual review.

juken-re tries on-device recognition first and asks before using the phone’s potentially network-backed speech service. Transcripts stay in memory for the current card. Tap **Stop voice mode** at any time.

On the experimental `feature/vosk-recognition` branch, download the `juken-vosk-test-apk` artifact. In the demo, open **Review settings → Voice mode → Speech recognizer**. Android is the default. Selecting **Vosk**, **Parakeet**, or **Parakeet Japanese** reveals model downloads for that engine. Tap the language you want and wait for **Ready on this device**.

| Speech recognizer | When it listens |
| --- | --- |
| Android | The phone handles every attempt. |
| Vosk / Parakeet / Parakeet Japanese | The downloaded offline model handles supported languages (`Parakeet` falls back to Android if its optional Japanese pack is not installed; `Parakeet Japanese` handles Japanese readings offline and uses Android for English meanings). |
| Android, then Vosk / Parakeet / Parakeet Japanese on retry | Android handles the first answer. The offline model handles a repeat when the corresponding language model is installed. |
| Vosk / Parakeet / Parakeet Japanese + Android (Android 13+) | Speak once. The offline engine captures the answer and Android’s on-device recognizer checks the same audio if it supports recorded input. |

Combined mode keeps the recording in memory and grades once. Conflicting answers prompt a repeat. If Android cannot check the clip, juken-re uses the offline engine’s result. If the offline model is missing, combined mode uses the usual Android recognition flow. An ambiguous Japanese spelling still needs evidence of the spoken reading.

Vosk downloads the English (40 MB) and Japanese (48 MB) ZIPs from the [juken-re language pack release](https://github.com/jc-tanedo/juken-re/releases/tag/vosk-models-v1) and checks each SHA-256 digest before installation. The original models are listed in the [Vosk model catalog](https://alphacephei.com/vosk/models).

Parakeet runs offline via [`k2-fsa/sherpa-onnx`](https://github.com/k2-fsa/sherpa-onnx) using Silero VAD (`silero_vad.int8.onnx`) for utterance endpointing and NVIDIA’s quantized NeMo models from the `k2-fsa/sherpa-onnx` `asr-models` release (with SHA-256 verification before installation):
- **Parakeet (English):** `sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8` (~460 MB), derived from NVIDIA [`parakeet-tdt-0.6b-v2`](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Parakeet Japanese:** `sherpa-onnx-nemo-parakeet-tdt_ctc-0.6b-ja-35000-int8` (~467 MB), derived from NVIDIA [`parakeet-tdt_ctc-0.6b-ja`](https://huggingface.co/nvidia/parakeet-tdt_ctc-0.6b-ja) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

For reading cards, juken-re compares pronunciations and preserves vowel length and small っ. It uses an offline index of common multi-character words with one listed reading, derived from [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project). The index is © Electronic Dictionary Research and Development Group and distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The [data notice](modules/juken-speech/android/src/main/assets/JMdict-NOTICE.txt) identifies the source snapshot.

For a local build, use JDK 17 and Node.js 24 LTS. Install Android SDK Platform 37.0 and Build Tools 36.0.0 and 37.0.0 through Android Studio, then run `yarn install --frozen-lockfile` and `yarn android` with a device or emulator connected.

<a href="https://play.google.com/store/apps/details?id=com.wk.wanianki" target="_new">
  <img src="https://user-images.githubusercontent.com/2817993/82146513-8dfb8500-9853-11ea-9769-bb2f81a1afe1.png" height="40" alt="Juken Google Play">
</a>

### Web

<a href="https://juken.io" target="_new">
  <img src="https://user-images.githubusercontent.com/2817993/82254164-08fb9300-995b-11ea-9637-6ac42e78359e.png" height="40" alt="Juken Web">
</a>

Juken is available on the web, and it is optimized for the desktop experience. You can do your reviews using only your keyboard; space to reveal the answer and arrow keys to submit instead of the swipe gestures (although gestures are still available for touch screen devices using the web app). Juken is also optimized for the mobile web. You can go to [juken.io](https://juken.io) on your mobile browser and have a decent review experience (although native apps offers a much superior experience and are recommended).

## Contributors ✨

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tr>
    <td align="center"><a href="https://github.com/tiagoben"><img src="https://avatars2.githubusercontent.com/u/10171452" width="100px;" alt=""/><br /><sub><b>Tiago Bento</b></sub></a><br />
      <a href="https://github.com/oguzgelal/juken/commits?author=tiagoben" title="Commits">📖</a>
      <a href="https://github.com/oguzgelal/juken/pulls?q=is%3Apr+author%3Atiagoben" title="Pull Requests">👀</a>
   </td>
    <td align="center"><a href="https://github.com/joyalicegu"><img src="https://avatars2.githubusercontent.com/u/16532904" width="100px;" alt=""/><br /><sub><b>Joy Alice Gu</b></sub></a><br />
      <a href="https://github.com/oguzgelal/juken/commits?author=joyalicegu" title="Commits">📖</a>
      <a href="https://github.com/oguzgelal/juken/pulls?q=is%3Apr+author%3Ajoyalicegu" title="Pull Requests">👀</a>
   </td>
    <td align="center"><a href="https://github.com/asutekku"><img src="https://avatars2.githubusercontent.com/u/6080627" width="100px;" alt=""/><br /><sub><b>Aku Mäkelä</b></sub></a><br />
      <a href="https://github.com/oguzgelal/juken/commits?author=asutekku" title="Commits">📖</a>
      <a href="https://github.com/oguzgelal/juken/pulls?q=is%3Apr+author%3Aasutekku" title="Pull Requests">👀</a>
   </td>
  </tr>
</table>

<!-- markdownlint-enable -->
<!-- prettier-ignore-end -->
<!-- ALL-CONTRIBUTORS-LIST:END -->


## Feature Requests

I am planning to maintain Juken and add in more features down the line. Needless to say, I'm open to feature requests. To see what's planned and get insights on the roadmap, you can check out the tickets under each [milestone](https://github.com/oguzgelal/juken/milestones), tickets related to new features will have an `enhancement` tag. You can also head over to [issues](https://github.com/oguzgelal/juken/issues) section and submit your own feature request. 


## Reporting Bugs

If you find a bug in Juken, reporting it would be much appreciated. You can head over to the [open issues](https://github.com/oguzgelal/juken/issues) section and submit the issue from there. I'll try to fix bugs as quick as possible. Reporting bugs is easy, I made a crash screen that shows the error details (as shown below), so you can just take a screenshot of it and include it in your ticket.

<img src="https://user-images.githubusercontent.com/2817993/82118683-8b305f80-9781-11ea-9a74-633421342a80.PNG" width="320" />



## Further Contact

If you like to contact me direcly, you can do so by sending an email to [o.gelal77@gmail.com](mailto:o.gelal77@gmail.com).


## Mentions

Our preview images were created using '[Previewed](https://previewed.app)' at [https://previewed.app](https://previewed.app). Thanks Previewed!
