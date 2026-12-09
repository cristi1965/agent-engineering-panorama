# 模型原理与 Python · Model foundations and Python

本模块已合并进 Agent 工程全景；后续在本仓库维护。

This module is maintained as part of Agent Engineering Panorama.

## 入口 / Entry points

- [12 节原理主线](index.html)：从数据、训练到模型调用与方案选择。A guided route through data, training, models and application choices.
- [48 节深入资料库](library.html)：16 节直觉导读与 32 节项目模块，含 Python 起始代码、提示和参考答案。16 introductory and 32 project-oriented lessons with Python starters, hints and solutions.
- [返回 Agent 工程全景](../index.html)：Agent 循环、工具、权限、状态、检索和发布。Agent loops, tools, permissions, state, retrieval and release.

12 节主线会引用 48 节资料库，它们不是 60 个互不重复的章节。现有第 25–31 章负责把原理连接到 Agent 选型与部署；本模块负责更细的数值推演、模型机制与 Python 演练。

The 12-lesson route references the 48-lesson library; they are not 60 non-overlapping topics. Chapters 25–31 connect model mechanisms to Agent selection and deployment. This module provides numerical experiments and Python practice.

## 运行与记录 / Runtime and records

阅读与本地静态资源不需要模型 API。Python 在独立 Web Worker 中使用固定 Pyodide 0.27.7；首次运行需联网下载依赖。每次执行上限 5 秒，初始化上限 60 秒，输出限制 6000 字符。这里不运行上游 PyTorch/TensorFlow 训练任务。

Reading requires no model API. Python uses pinned Pyodide 0.27.7 in a fresh Web Worker; the first run needs network access. Execution is limited to 5 seconds, initialization to 60 seconds and output to 6000 characters. These exercises do not run upstream PyTorch/TensorFlow training.

原 storage key、单元编号和下载入口保留。记录保存在当前浏览器 origin；旧 GitHub Pages 域名中的记录不会自动搬到本机或新域名。迁移前可在旧入口导出记录。Go 与 Python 的记录和运行证明分别保存。

Existing storage keys and lesson IDs are preserved. Records belong to the current browser origin and are not automatically transferred from the former GitHub Pages site. Export old records before migration. Go and Python execution evidence remains separate.

## 内容来源 / Attribution

合并来源：cristi1965/ml-learning-guide，提交 c69652212e6aa9bd3b328345675635d987a72e1d。原文入口：<https://github.com/cristi1965/ml-learning-guide>。

Source snapshot: cristi1965/ml-learning-guide at c69652212e6aa9bd3b328345675635d987a72e1d.

原始模型源码参考 samitmohan/ML 固定提交 2f0931342a5661d2aefd3f21d90301bd4321e057。课程中的源码节选带文件与行号；中文说明和小型演练为派生讲解，不对上游源码重新授权。编辑器许可见 vendor/EDITOR-LICENSES.txt。来源文件哈希见主仓库 source/model-guide-import.json。

Model source references use samitmohan/ML at the pinned revision above: <https://github.com/samitmohan/ML>. Source excerpts retain file/line attribution; explanatory material and small exercises do not relicense upstream code. Editor notices are in vendor/EDITOR-LICENSES.txt; snapshot hashes are recorded in the parent repository.

## 重建 / Rebuild

从主仓库运行 / From the parent repository:

```sh
python3 interactive/model-guide/scripts/build-course.py
python3 interactive/model-guide/scripts/build-mainline.py
node tools/merge-model-guide.cjs
```

代码编辑器重新打包需在本目录安装 package-lock.json 固定的开发依赖；正常阅读不需要 npm 安装。

Rebuilding the editor requires the pinned development dependencies. Reading the module needs no npm installation.

完整源码行号校验需设置 `ML_SOURCE_ROOT`，指向上述固定版本的上游源码目录。Full source-line verification requires `ML_SOURCE_ROOT` pointing to the pinned upstream checkout.

## 奶茶店案例 / Milk-tea shop examples

12 节主线与 48 节资料库统一使用虚构奶茶店业务说明机制。价格、促销与退款规则均为示例。小数杯数为标准杯折算量。真实上游源码、数据集名与行号保留，不能将教学算例当成已部署门店系统。

The guided route and library use fictional milk-tea shop examples. Prices, promotions and refund rules are illustrative. Fractional quantities represent standard-cup equivalents. Upstream code, dataset names and source-line references retain their original meaning.
