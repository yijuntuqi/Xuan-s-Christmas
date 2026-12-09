# 第三方依赖声明 / Third-Party Notices

本项目在某些模块中使用了以下第三方开源软件。它们的版权与许可归各自所有者所有，本项目对其作者表示感谢。

## Three.js

- **版本**：r160（本地文件 `vendor/three/`）
- **许可**：MIT License
- **版权**：Copyright © 2010-2024 three.js authors
- **主页**：https://threejs.org/
- **许可证全文**：https://github.com/mrdoob/three.js/blob/master/LICENSE

本项目使用了 `three.module.js`、`OrbitControls.js`、`RoomEnvironment.js`。

## MediaPipe Tasks Vision

- **版本**：0.10.21（本地文件 `vendor/mediapipe/` 与生成产物）
- **许可**：Apache License 2.0
- **版权**：Copyright © Google LLC
- **主页**：https://ai.google.dev/edge/mediapipe
- **许可证全文**：https://www.apache.org/licenses/LICENSE-2.0

本项目使用了 `vision_bundle.mjs`、`wasm/` 下的 WASM / JS 运行时，用于浏览器端手部关键点检测（Hand Landmarker）。

## open-source-hands / hand-gesture-kit

- **来源**：https://github.com/abouchedidxcode/open-source-hands
- **本地文件**：`vendor/hand-gesture-kit/`
- **许可**：MIT License
- **版权**：Copyright © 2026 abouchedidxcode
- **许可证全文**：`vendor/hand-gesture-kit/LICENSE`

本项目原样使用该项目的 `GestureEngine`、姿态识别、动作识别、One Euro 平滑与 MediaPipe 转换代码，用于比耶祝福和握拳事件。

## gesture-Christmas_tree-3d_with_photo

- **来源**：https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo
- **许可**：MIT License
- **许可证全文**：https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo/blob/main/LICENSE

`app.js` 的捏合识别采用该项目的手掌长度归一化算法与判定阈值，并增加松开后再次抽取的触发状态。

## hand_landmarker.task 模型

- **来源**：Google MediaPipe 官方预训练手部关键点模型
- **许可**：Apache License 2.0
- **说明**：模型文件仅用于浏览器端本地推理，随项目一同分发以便离线使用。

---

上述第三方组件的原始版权声明与许可条款仍然有效。本项目自己的源代码采用 [MIT License](./LICENSE)。
