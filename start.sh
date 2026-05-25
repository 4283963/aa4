#!/bin/bash

echo "=========================================="
echo "  黑茶金花智能管理系统"
echo "=========================================="
echo ""

echo "请选择要启动的服务："
echo "1. 后端 AI 服务 (tea-ai)"
echo "2. Web 管理端 (tea-dash)"
echo "3. 全部启动"
echo ""

read -p "请输入选项 (1/2/3): " choice

case $choice in
    1)
        echo ""
        echo "启动后端 AI 服务..."
        cd tea-ai
        python3 -m venv venv
        source venv/bin/activate
        pip install -r requirements.txt
        uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
        ;;
    2)
        echo ""
        echo "启动 Web 管理端..."
        cd tea-dash
        npm install
        npm run dev
        ;;
    3)
        echo ""
        echo "启动全部服务..."
        echo ""

        echo "启动后端 AI 服务 (端口 8000)..."
        cd tea-ai
        python3 -m venv venv
        source venv/bin/activate
        pip install -r requirements.txt
        uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
        AI_PID=$!

        sleep 3

        echo ""
        echo "启动 Web 管理端 (端口 3000)..."
        cd ../tea-dash
        npm install
        npm run dev &
        DASH_PID=$!

        echo ""
        echo "=========================================="
        echo "  服务已启动！"
        echo "  后端 API: http://localhost:8000"
        echo "  API 文档: http://localhost:8000/docs"
        echo "  Web 管理端: http://localhost:3000"
        echo "=========================================="
        echo ""
        echo "按 Ctrl+C 停止所有服务"

        trap "kill $AI_PID $DASH_PID 2>/dev/null; exit" INT
        wait
        ;;
    *)
        echo "无效选项"
        exit 1
        ;;
esac
