# Two Of Us Tally

构建并准备上线的中文移动优先双人私密共享记账 Web App「两小账」。主要在手机浏览器，微信可分享邀请链接，无需安装。必须真实实现云端数据库和跨设备同步，禁止用 localStorage 假装同步。优先 Lovable Cloud/Supabase。访客通过匿名认证（若不可用则用真实登录机制）创建账本，输入昵称，生成高熵一次性邀请链接；第二人打开输入昵称加入，最多两名，服务端事务校验并保证并发安全。数据库 RLS 按账本成员约束所有账单/成员/复盘读写，创建者可改删自己的账单，照片使用私有存储和成员限定策略，或在受 RLS 保护的账单数据内存压缩后的图片。禁止任何公开读取或默认共享账本，禁止在 URL 放数据或服务端 secret。实际测试跨两个独立会话，验证非成员无法读取。
首页默认今天，Asia/Shanghai 自然日，日期切换、双人总额和各自小计、可按人筛选的按时间排序消费时间轴。每笔清晰显示时间、消费人、项目名、人民币价格、分类和照片/贴纸。固定醒目的「记一笔」，弹层表单含名称、金额（存整数分）、分类、时间、拍照和从相册选择、可点选的可爱小贴纸（咖啡、蛋糕、花、等约 12 个），照片和贴纸都可选，手机压缩图片，保存错误可重试、避免重复提交，支持改删本人记录。独立「复盘」标签，日期切换、两人支出对比条形图、按类分布、笔数和当日可编辑复盘笔记（按人独立保存并互相可见）。顶部邀请入口，复制及原生分享。把「体验示例」作为明确的可选模式，与真实账本严格隔离，可让访客先看体验。所有功能真实可操作。视觉风格是可爱、克制、精致的日系手账：暖奶油纸底 #FAF8F2、深墨棕正文、浅开心果绿和花瓣粉分别代表两人、梅子色主操作、细边框、柔和大留白、时间轴小圆点和贴纸；用有辨识度的中文标题字体、价格数字清晰排版；桌面居中舒展，手机单手友好，避免堆叠装饰文案。提供视觉完整的空状态与连接错误状态。请优先完成实现与可用性验证，并在结果说明后端是否启用、实际验证了什么。

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://two-of-us-tally.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/708ad8f3-9b8e-49ce-add2-9eb7db7bf484).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
