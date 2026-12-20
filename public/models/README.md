# 3D 素材目录

此目录只放随站点发布的本地模型和贴图，不引用运行时 CDN。

## 约定

- 首选单一二进制 `.glb`，放在 `public/models/`；贴图放在 `public/textures/`。
- 解码器（Draco/KTX2/Meshopt）放在 `public/decoders/`，路径由 `src/data/interactions.ts` 配置。
- 主模型建议控制在 5 MB 内，移动端贴图不超过 2048；更大的素材先离线压缩，不直接进仓库。
- 每个外部素材都在本文件记录来源、作者、许可证和优化方式。没有许可证信息的素材不发布。
- 下载或解压的素材先独立检查，不执行素材中附带的脚本。

## 当前状态

尚未绑定用户提供的正式模型。页面使用 `src/experience/ModelHost.ts` 中的程序化星核占位；`heroModel` 保持 `null`。

## 接入

1. 将素材放入对应目录并补充许可证记录。
2. 在 `src/data/interactions.ts` 设置 `heroModel.url`、比例、位置及需要的解码器路径。
3. 运行 `npm run build`、`npm run check` 和 `npm run test:e2e`。
4. 在桌面和移动端检查模型加载、交互、文本回退与性能。

## 素材记录

| 文件 | 来源 | 作者 | 许可证 | 处理 |
| --- | --- | --- | --- | --- |
| 待补充 | 待补充 | 待补充 | 待补充 | 待补充 |
