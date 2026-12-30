# Third-party parts

The studio itself is MIT, see `LICENSE` in the repository. These parts come from others and keep their own licences.

| Part | Where | From | Licence |
|---|---|---|---|
| Hand mesh (positions, joints and weights of a generic right hand; axes changed, numbers rounded) | `studio/engine/hand.json` | `@webxr-input-profiles/assets` 1.0.20, https://github.com/immersive-web/webxr-input-profiles | MIT, text below |
| Mukta (SemiBold, ExtraBold) | `studio/fonts/Mukta-*.ttf` | Girish Dalvi, Ek Type | SIL Open Font License 1.1, `studio/fonts/OFL-Mukta.txt` |
| Baloo 2 (ExtraBold) | `studio/fonts/Baloo2-800.ttf` | The Baloo 2 Project Authors | SIL Open Font License 1.1, `studio/fonts/OFL-Baloo2.txt` |

Fetched by `studio3d/get.py` when you ask for it, and not part of this repository: people and movements of the Microsoft Rocketbox Avatar Library, https://github.com/microsoft/Microsoft-Rocketbox, MIT, Copyright (c) 2020 Microsoft. The person in the 3D pictures of the README is `Business_Female_01` from this library.

Installed by you and not part of this repository: `@napi-rs/canvas` (MIT), ffmpeg (LGPL or GPL, depending on the build), numpy, scipy, Pillow and OpenCV for new backgrounds, and Blender as a Python module (`bpy`, GPL) for 3D people.

## Licence of the hand mesh

MIT License

Copyright (c) 2019 Amazon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is furnished
to do so, subject to the following conditions:

The above copyright notice and this permission notice (including the next
paragraph) shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS
OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF
OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
