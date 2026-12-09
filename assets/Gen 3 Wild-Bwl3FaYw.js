var e=`---
title: "绿宝石实机野生乱数"
navDrawerTitle: "野生乱数"
description: "学习在绿宝石实机进行野生乱数，获得理想个体、性格及异色宝可梦。支持丑丑鱼、百变怪、狩猎地带宝可方块、大量出现、钓鱼、碎岩及绘画重置种子。"
slug: "zh-emerald-wild"
translation:
  enSlug: "emerald-wild"
  language: "zh"
---

## 介绍

使用甜甜香气、钓鱼或碎岩可以遭遇野生宝可梦。野生乱数只需要一次精确到单帧的按键，校准也比较快速可靠。
野生宝可梦可以用你喜欢的精灵球捕捉。

不过需要注意：

- 并非所有个体值与性格组合都能出现。野生生成的六项完美个体宝可梦只可能有九种性格：温和、慎重、坦率、勤奋、乐天、内敛、天真、马虎、胆小，且只会在 16 个特定 PSV（对应 TID/SID 组合）下成为异色。
  - 可以通过 ACE 暂时改变 TID/SID，绕过异色限制。
  - [孵化乱数](/retail-emerald-egg)没有这些性格和异色限制。
- 即使设置和按键流程相同，生成结果也不一定相同。通常有三种可能的[生成方式](/gba-methods)：Wild-1、Wild-2、Wild-4。选择合适的[队首宝可梦](/gba-methods-lead-impact)，可以提高触发指定生成方式的概率。

如果只想获得异色宝可梦，不要求特定的个体值或性格，可以参考[简化版野生异色乱数指南](/emerald-wild-shiny)。

<Wild3ShowInstructionsControl />

<Wild3Instructions>

## 流程概述

- **第一步**：确定合适的地图、推进帧数和队首宝可梦。
- **第二步**：可选，创建对战录像，也可以结合绘画重置种子，加快每次尝试。
- **第三步**：捕捉并校准，直到获得目标宝可梦。

如果已经知道目标帧数和操作设置，可以直接进入第二步。如果已有对战录像，可以直接进入第三步。

</Wild3Instructions>

<Stepper titles={["寻找合适设置", "创建对战录像及其他准备", "捕捉与校准"]}>

<Step step={0}>

### 寻找合适设置

<Wild3Instructions>

确定获得目标宝可梦所需的地图、推进帧数和队首宝可梦。

1. 填写异色、个体值、性格等目标条件。
2. 指定允许考虑的设置，例如地图、队首宝可梦和大量出现。
   - 只有以异色为目标时才需要 TID/SID。如何[查找 SID](/gen3-sid/)。
3. 点击“Generate”，生成符合条件的宝可梦列表。
4. 选择目标宝可梦，优先考虑出现概率（Likelihood）高、推进帧数低的结果。
5. 从目标宝可梦对应的方案中选择一种，优先考虑出现概率高的方案。
   - 同一目标宝可梦通常有多种获取方式，其中一些更容易操作，也更稳定。

</Wild3Instructions>

<Wild3TargetSetupSearcher_WithSetTargetSetup />

</Step>

<Step step={1}>

<EmeraldWildAceChangeSid_WithTargetSetup />

### 创建对战录像

<Wild3Instructions>

对战录像可以保存和恢复乱数状态。利用此技巧，只需完整等待一次，后续每次乱数重试都会快很多。

在对战开拓区结束战斗后，无论胜负都可以保存录像。录像会记录战斗开始时的乱数状态。打开训练家卡，选择“Battle Record”，就能在任意地点播放录像，并将乱数状态重置为录像中战斗开始时的状态。

如果不使用绘画重置种子，创建对战录像是可选的。

如果所选方案不需要绘画重置种子，可以在此步骤开始时选择 **Skip Battle Video**。

</Wild3Instructions>

<EmeraldWildPaintingReseeding_WithTargetSetup />

</Step>

<Step step={2}>

### 捕捉与校准

<Wild3Calib_WithTargetSetupAndBattleVideo />

</Step>

</Stepper>

## 后续待补充

- 支持通过 ACE 重置种子。

## 特别鸣谢

- RainingChain：研究周期范围以估算生成方式概率，制作多队首搜索器、多生成方式生成器及网页工具。
- E-Sh4rk、Mettrich、Merrp、Sleipnir17、Shao 及其他参与[绿宝石 ACE 研究](https://e-sh4rk.github.io/)的成员。
- Sorendog：最初的野生生成工具。
- Shao：计算取模运算所需周期数的函数。
- 中文翻译：白希洛/Hakuhiro
`;export{e as default};