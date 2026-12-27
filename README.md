# 泽坤围棋

[互动课堂](https://northkun666.github.io/zekun-go/) · [棋力训练](https://northkun666.github.io/zekun-go/#practice) · [双人对弈](https://northkun666.github.io/zekun-go/play/)

## 从第一手开始

点击课堂或训练里的棋子，青色圆点会标出这块棋的气。试着填掉中央白子的最后一口气。需要帮助时可以查看提示或播放演示。演示不计入学习进度，完成记录保存在当前浏览器。

20 节互动课分为围棋入门、实战基础、死活与手筋、布局与官子。12 道训练题可复习提子、救棋、手筋与死活。题目按指定教学变化判断答案，不评价其他实战变化的优劣。

## 与朋友下棋

选择 9、13 或 19 路棋盘，创建房间，复制邀请链接给好友。也可共用设备同屏对弈。在线模式通过 [PeerJS Cloud](https://peerjs.com/server/cloud) 的免费信令建立 WebRTC 数据通道。无须注册、绑定支付方式或配置云数据库。房间号放在 URL 片段中。

- 双方要保持在线。房主浏览器负责校验操作并同步棋谱。刷新原标签页可以尝试重连，离开房间会清除本页的对局缓存。
- 直连可能让对手获知网络地址。请只与信任的人分享链接。受限网络或公共信令不可用时可能无法建立连接，仍可同屏下棋。
- 黑先白后，禁止自杀和重复全局棋形。白贴 7.5 点，面积计分。双方连续停一手后共同标记死子并确认得分。有争议可以继续对局。棋谱可下载为 SGF 文件。

## 本地开发

静态站点，无需打包。用本地 HTTP 服务打开根目录，例如运行 `python -m http.server 8000 --bind 127.0.0.1` 后访问 `http://127.0.0.1:8000/`。在 Node.js 24 下运行 `node --test tests/go.test.mjs` 检查棋规、题解和对局状态。

GitHub Pages 使用公开仓库 main 分支根目录。没有付费服务或自定义工作流。

## 素材

山水和棋盘木纹为本项目生成。图标、棋盘与棋子由 SVG 和 CSS 绘制，落子音效由 Web Audio 合成。网页内置 [PeerJS 1.5.5](assets/PeerJS-LICENSE.txt)，标题使用 [Noto Serif SC](assets/NotoSerifSC-OFL.txt) 和 [Ma Shan Zheng](assets/MaShanZheng-OFL.txt) 的子集。
