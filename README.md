<p align="center"><img src="banner.svg" alt="A door at two minutes to midnight" width="100%"></p>

# Twelve Minutes · Двенадцать минут

**An evening-long augmented reality game for one phone, one flat and everybody in it.**

It is 23:48 on New Year's Eve, and midnight has gone missing. Somebody rings at your real front door. You open it, and the phone sees that you did.

From then on the story happens in your own rooms. Life-size characters walk in, argue, hide, and send you to find the twelve lost minutes. The only controls are the things people do anyway: opening a door, bowing, showing a plate of food, pointing, holding the camera steady.

## How it plays

| You really do this | The game notices |
|---|---|
| Open the front door or a cupboard | The camera finds the door, watches it move, and somebody comes out |
| Hold the phone on your own fridge | A character walks up, takes the handle, and it swings open, light, shelves and all |
| Bow | The phone dips with you |
| Show a dish, an outfit, a book | The phone recognises it and the characters have opinions |
| Step into the picture | Somebody notices and has a word with you |
| Speak | The character in front of you answers, in character, and remembers your name |

One phone is enough. Play alone or hand it round.

## Starting

1. Open the link you were sent, all of it, including the part after `#`. That part is the key: without it the page stays shut.
2. Use **Safari** on an iPhone or **Chrome** on Android. Allow the camera, the motion sensors and the microphone.
3. Wait until the page says the whole evening is on the phone (about 200 MB, so use Wi-Fi). After that a weak connection only affects live conversation.
4. Turn the sound up, close your front door, stand where you can see it, and press **Начать**.

## Under the hood

- **Story and senses** are one Kotlin Multiplatform core, compiled to JavaScript here: door detection and tracking, gestures, the script, the staging, the acting.
- **Drawing** is plain WebGL 2, with no engine and no framework.
- **Acting**: each spoken line is matched, phrase by phrase, to a moment of a real recorded performance, so body, hands and face come from one living person. Lips follow every letter.
- **Your own furniture**: a phone that measures no distances finds a cupboard by following its edges while your hand moves. The fridge door that swings open is a photograph of yours, taken a moment before.
- **Recognition** runs on the phone. Camera pictures never leave it.
- **Conversation**: while you talk to a character, sound from the microphone goes to that character's voice service. The characters are artificial intelligence, recorded lines included, and the calls are set not to be stored.
- Everything personal to the evening is encrypted with the key in the link.

## Thanks

- Room tracking on iPhone: 8th Wall XR Engine by Niantic Spatial, unmodified, under the [XR Engine License Agreement](xr/LICENSE.txt).
- Performances: [BEAT](https://pantomatrix.github.io/BEAT/) and [BEAT2](https://pantomatrix.github.io/EMAGE/) (Liu et al.), Apache-2.0. Walking and standing: [100STYLE](https://doi.org/10.5281/zenodo.8127870) (Mason, Starke, Komura), CC BY 4.0, changed; the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), NSF EIA-0196217.
- Recognition: [CLIP ViT-B/32](https://github.com/openai/CLIP) and [ONNX Runtime](https://onnxruntime.ai), MIT.
- Voices: [ElevenLabs](https://elevenlabs.io).

A private, noncommercial present for one New Year's Eve. All rights to the characters, artwork, text and music stay with their owners.
