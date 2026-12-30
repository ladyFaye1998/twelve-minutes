<p align="center"><img src="poster.jpg" alt="New Year's Eve: a great round time machine, a clock with a whirl of time inside, dressed in fir branches and wearing a crown, at twelve minutes to midnight" width="520"></p>

# Ёлки-палки, царь! · Good Grief, a Tsar!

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
| Press the shutter | Everybody looks into the lens, and the picture of your room with its guests is yours |

One phone is enough. Play alone or hand it round.

## Starting

1. Open the link you were sent, all of it, including the part after `#`. That part is the key: without it the page stays shut.
2. Use **Safari** on an iPhone or **Chrome** on Android. Allow the camera, the motion sensors and the microphone.
3. Wait until the page says the whole evening is on the phone (about 200 MB, so use Wi-Fi). After that a weak connection only affects live conversation.
4. Close your front door, turn the sound and the lights on, press **Начать**, and walk up to the door as you would for any guest.

## Under the hood

- **Story and senses** are one Kotlin Multiplatform core, compiled to JavaScript here: door detection and tracking, gestures, the script, the staging, the acting.
- **Drawing** is plain WebGL 2, with no engine and no framework.
- **Acting**: every spoken line has a score of its own, phrase by phrase, and every movement of body, hands and face is written joint by joint. Two who talk to each other look at each other. Lips follow every letter.
- **Feet on the floor**: a phone tells a web page nothing about distances, so a small network of our own looks at the camera picture twice a second and marks the bare floor. People stand, walk and come in only there; where a room is too tight, the game asks for a clearer spot.
- **A hole in your own wall**: a second network finds real bare walls, and the sixteenth century opens in one of them, never over a door or a cupboard. A third remembers what the rooms look like, so that everything is still in its place when the phone has lost its bearings.
- **Your own furniture**: a phone that measures no distances finds a cupboard by following its edges while your hand moves. The fridge door that swings open is a photograph of yours, taken a moment before.
- **Recognition** runs on the phone. Camera pictures never leave it.
- **Conversation**: while you talk to a character, sound from the microphone goes to that character's voice service. The characters are artificial intelligence, recorded lines included, and the calls are set not to be stored.
- Everything personal to the evening is encrypted with the key in the link.

## Thanks

- Room tracking on iPhone: 8th Wall, unmodified. This product includes the XR Engine software developed by Niantic Spatial, Inc. Copyright © 2026 Niantic Spatial, Inc. All rights reserved. Used under the [XR Engine License Agreement](xr/LICENSE.txt), provided “as is”, without warranties.
- How far and how fast living people move while they talk, walk and stand was measured on [BEAT](https://pantomatrix.github.io/BEAT/) and [BEAT2](https://pantomatrix.github.io/EMAGE/) (Liu et al.), [100STYLE](https://doi.org/10.5281/zenodo.8127870) (Mason, Starke, Komura) and the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), NSF EIA-0196217. None of these recordings is in the game.
- Recognition: [CLIP ViT-B/32](https://github.com/openai/CLIP) and [ONNX Runtime](https://onnxruntime.ai), MIT.
- Seeing the floor: a network of our own, built on [MobileNetV4](https://github.com/huggingface/pytorch-image-models) (timm, Apache-2.0) and taught with Apple's [ARKitScenes](https://github.com/apple/ARKitScenes) recordings, for noncommercial use.
- Seeing bare walls: [EfficientViT-Seg B1](https://github.com/mit-han-lab/efficientvit) (Cai, Li, Hu, Gan, Han), Apache-2.0, converted; [licence and changes](test/vision/efficientvit-LICENSE).
- Knowing a place again: [XFeat](https://github.com/verlab/accelerated_features) (Potje, Cadar, Araujo, Martins, Nascimento), Apache-2.0, converted; [licence](test/vision/xfeat-LICENSE).
- Voices: [ElevenLabs](https://elevenlabs.io).
- Lettering of the name: cut down from [Ruslan Display](https://fonts.google.com/specimen/Ruslan+Display) (Snarsky, Masharov, Vladimirov), SIL Open Font License 1.1.

A private, noncommercial present for one New Year's Eve. All rights to the characters, artwork, text and music stay with their owners.
