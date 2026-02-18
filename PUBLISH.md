# 项目上传 GitHub 与完整部署流程

按顺序完成以下步骤，即可将项目推送到 GitHub，并通过 Actions 自动构建镜像、部署到 Sealos。

---

## 一、在 GitHub 上创建仓库

1. 打开 [GitHub 新建仓库](https://github.com/new)
2. 填写仓库名（如 `danmu-detective` 或 `live-bullet-screen-analysis`）
3. 选择 **Public**，**不要**勾选 “Add a README file”
4. 点击 **Create repository**
5. 记下仓库地址，例如：`https://github.com/你的用户名/danmu-detective.git`

---

## 二、本地初始化并推送到 GitHub

在项目根目录（与 `package.json`、`frontend`、`server` 同级）执行。

**首次使用 Git 请先配置用户信息（否则提交会报错）：**

```bash
git config --global user.email "你的邮箱@example.com"
git config --global user.name "你的名字或 GitHub 用户名"
```

### 方式 A：使用脚本（推荐）

```bash
# 赋予执行权限（仅首次需要）
chmod +x scripts/push-to-github.sh

# 执行并传入你在「一」中创建的仓库地址
./scripts/push-to-github.sh https://github.com/你的用户名/你的仓库名.git
```

脚本会自动完成：初始化仓库（若无）、`git add`、首次提交、设置 `main`、添加 `origin`、推送。

### 方式 B：手动执行命令

```bash
# 1. 初始化 Git（若尚未初始化）
git init

# 2. 添加所有文件（.gitignore 已排除 node_modules、.env、构建产物等）
git add .

# 3. 首次提交
git commit -m "chore: 弹幕侦探项目初始化，含前端与后端"

# 4. 主分支命名为 main（与 GitHub Actions 触发分支一致）
git branch -M main

# 5. 添加远程仓库（将下面地址换成你在第一步创建的仓库地址）
git remote add origin https://github.com/你的用户名/你的仓库名.git

# 6. 推送到 GitHub（首次推送）
git push -u origin main
```

若远程已存在（例如已手动创建过 `origin`），可先查看并再推送：

```bash
git remote -v
# 如需修改：git remote set-url origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

---

## 三、配置 GitHub Actions 所需 Secrets（用于前端部署到 Sealos）

推送成功后，在 GitHub 仓库页面：

1. 进入 **Settings** → **Secrets and variables** → **Actions**
2. 点击 **New repository secret**，按需添加：

| Secret 名称     | 说明 |
|----------------|------|
| `ACR_REGISTRY` | 阿里云 ACR 地址，如 `registry.cn-hangzhou.aliyuncs.com` |
| `ACR_NAMESPACE`| ACR 命名空间 |
| `ACR_USERNAME`| ACR 登录用户名 |
| `ACR_PASSWORD`| ACR 登录密码 / 固定密码 |
| `VITE_API_BASE`| （可选）生产环境后端地址，如 `https://你的后端域名` |

详细说明见 [frontend/DEPLOY.md](frontend/DEPLOY.md)。

---

## 四、触发前端构建并部署到 Sealos

- **自动**：之后每次修改 `frontend/` 或 `.github/workflows/deploy-frontend.yml` 并推送到 `main`，会自动构建镜像并推送到阿里云 ACR。
- **手动**：在仓库 **Actions** 页选择 **Build and Push Frontend to Aliyun ACR**，点击 **Run workflow**。

构建完成后，在 Sealos 中：

1. 使用镜像：`你的ACR地址/你的命名空间/danmu-detective-frontend:latest`
2. 若 ACR 为私有，在 Sealos 中配置该镜像仓库的拉取密钥（同上 ACR 用户名/密码）
3. 端口暴露 80，保存后即可访问前端

---

## 五、后续日常流程

1. **开发**：在本地修改代码
2. **提交**：`git add .` → `git commit -m "描述"` → `git push origin main`
3. **部署**：推送后若触发了前端 workflow，等 Actions 跑完，Sealos 拉取最新 `latest` 或重新部署即可看到更新

如需回滚，在 Sealos 中选用 Actions 摘要里带 `@sha` 的镜像标签部署即可。
