var e=`---
title: "野生宝可梦生成方式概率校准器"
navDrawerTitle: "生成方式概率校准"
description: "提高在《宝可梦 绿宝石》中遇到目标野生宝可梦的概率。"
slug: "zh-emerald-wild-method-likelihood-calculator"
translation:
  enSlug: "emerald-wild-method-likelihood-calculator"
  language: "zh"
---

<Gist>
  输入地图、推进帧数和队首宝可梦，比较各种生成方式（Wild1 至
  Wild5）对应的宝可梦，并通过调整队首宝可梦的周期速度和音频时序来校准各生成方式的概率。
</Gist>

**适用场景**：

- 了解为什么命中了正确的推进帧数，却始终遇不到目标宝可梦。
- 调整队首宝可梦的周期速度和音频设置，提高遇到目标宝可梦的概率。

<Wild3LikelihoodCalibrator />

## 致谢

- RainingChain
`;export{e as default};