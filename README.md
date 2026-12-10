# ARCADE VAULT · 经典游戏厅

十二款经典小游戏，纯前端实现，打开网页即玩，无需下载、无需账号、无广告。

- 在线地址：<https://staxss2008.github.io/staxss/>
- 技术栈：原生 HTML / CSS / JavaScript，零依赖、零构建

## 收录的游戏

| 游戏 | 类型 | 操作 |
| --- | --- | --- |
| 贪吃蛇 | 动作 | 方向键 / WASD / 滑动 |
| 俄罗斯方块 | 动作 | 方向键、空格硬降、P 暂停 |
| 2048 | 益智 | 方向键 / WASD / 滑动 |
| 扫雷 | 益智 | 左键翻开、右键插旗（初级 / 中级） |
| 打砖块 | 动作 | 鼠标或 ← → 控制挡板 |
| 乒乓 | 动作 | 鼠标或 ↑ ↓ 控制球拍 |
| 太空射击 | 动作 | ← → / A D 移动，自动开火 |
| 记忆翻牌 | 益智 | 点击翻牌，比步数 |
| 五子棋 | 益智 | 点交叉点落子，对战内置 AI |
| 井字棋 | 益智 | 三连即胜，对战极小化极大 AI |
| 数字华容道 | 益智 | 点击滑入空格，比步数 |
| 打地鼠 | 休闲 | 30 秒抢分，点按即敲 |

## 目录结构

```
index.html            入口，含首页 / 关于 / 游戏三个视图
assets/styles.css     全站样式（深色霓虹街机风、棋盘、虚拟方向键、响应式）
assets/app.js         框架：游戏注册、hash 路由、RAF 主循环、本地最高分、WebAudio 音效
assets/games/*.js     每款游戏一个文件，向 ARCADE.register 注册
```

## 本地运行

直接双击 `index.html` 即可。若浏览器对 `file://` 有限制，可起一个静态服务：

```powershell
python -m http.server 8080
# 浏览器打开 http://localhost:8080
```

## 新增一款游戏

1. 在 `assets/games/` 新建文件，调用 `ARCADE.register({...})`：

```js
ARCADE.register({
  id: 'demo', name: '示例', icon: '🎮', cat: '动作',
  desc: '一句话介绍', tags: ['键盘'], hint: '操作提示',
  bestMode: 'max',            // 'min' 表示步数 / 用时这类越小越好
  mount(root, api) {
    const { canvas, ctx } = api.canvas(480, 480);
    // ... 初始化
    return { tick(dt) { /* 每帧 */ }, key(e) { /* 键盘 */ }, destroy() {} };
  }
});
```

2. 在 `index.html` 底部按顺序加一行 `<script src="assets/games/demo.js"></script>`。

`api` 提供：`canvas(w,h)`、`pad(cb, opts)` 虚拟方向键、`setScore`、`setStatus`、`commit`（提交最高分）、`sfx(name)`、`restart()`。

## 成绩与隐私

最高分只写入浏览器 `localStorage`，键前缀 `arcade.v1.`，不上传任何服务器；清除站点数据即清零。

## 版权

十二款游戏的玩法属于公共领域的经典游戏类型；本站的代码、界面与文案均为原创实现，未打包任何第三方游戏成品、ROM、美术素材或音效文件。游戏名称与商标归各自权利人所有，本站仅作玩法演示。