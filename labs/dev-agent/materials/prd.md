# PRD-7 r3：匿名内容发布
项目 release-console，环境 staging。
发布请求必须提交 state=ready。
缺少 state 时返回 400 FIELD_MISSING；state 非 ready 时返回 409 NOT_READY。
发布失败时保留草稿且不显示成功；只有接口成功才显示发布成功。
