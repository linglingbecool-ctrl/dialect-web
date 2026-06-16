# 方言调查字表网页

这是一个可部署到 GitHub Pages 的静态网页版本。

## 文件结构

```text
dialect-web/
├── index.html
├── style.css
├── script.js
├── data/
│   ├── data.js
│   ├── entries.json
│   └── 方言调查字表.sqlite
├── .nojekyll
└── .github/
    └── workflows/
        └── pages.yml
```

## 静态部署说明

- `index.html` 引用 `./style.css`、`./data/data.js` 和 `./script.js`。
- 页面实际浏览数据来自 `data/data.js`。
- `data/方言调查字表.sqlite` 保留为原始数据库文件，当前前端不直接查询 SQLite。
- 不需要 Node、Python、后端服务或数据库服务。

## GitHub Pages

上传这个文件夹内容到 GitHub 仓库根目录后，在仓库设置中启用 GitHub Pages，并选择 GitHub Actions 作为发布来源。
