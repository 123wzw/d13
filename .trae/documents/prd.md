# Modbus RTU网关配置工具 - 产品需求文档

## 1. 项目概述

### 1.1 项目背景
开发一个运行在Chrome浏览器上的Modbus RTU网关配置工具，通过Web Serial API直接连接物理串口，实现对Modbus设备的配置和数据采集。

### 1.2 项目目标
- 提供浏览器端串口配置界面
- 支持标准Modbus RTU协议通信
- 实时显示设备数据（温度、电压等）
- 后端服务负责数据持久化和日志转发

### 1.3 目标用户
工业自动化工程师、设备运维人员、Modbus设备开发者

## 2. 功能需求

### 2.1 串口配置功能
- 波特率选择：9600, 19200, 38400, 57600, 115200
- 数据位选择：7, 8
- 停止位选择：1, 2
- 校验位选择：None, Odd, Even
- 串口连接/断开控制

### 2.2 Modbus通信功能
- 发送标准Modbus RTU十六进制指令帧
- 支持0x03功能码（读取保持寄存器）
- 自动计算CRC16校验
- 报文解析和数据提取

### 2.3 数据展示功能
- 实时仪表盘显示解析后的数据
- 温度、电压等参数实时更新
- 数据历史记录展示

### 2.4 后端服务功能
- 接收前端HTTP POST数据
- SQLite数据持久化存储
- 日志转发服务
- 配置数据持久化

## 3. 技术约束

### 3.1 前端技术栈
- React 18+
- TypeScript
- Web Serial API
- CSS Modules / Tailwind CSS

### 3.2 后端技术栈
- Node.js + Express
- SQLite数据库
- RESTful API

### 3.3 浏览器要求
- Chrome 89+ (支持Web Serial API)

## 4. 文件结构规范

```
src/
├── serial/
│   └── protocol.ts      # Modbus CRC16校验和报文组包
├── components/
│   └── Dashboard.tsx    # 实时仪表盘组件
server/
├── db.ts                # SQLite连接
└── routes/
    └── data.ts          # 数据接收API
```

## 5. 设计原则

### 5.1 美学方向
采用**工业/ utilitarian** 风格，体现专业工具的特性：
- 深色主题，高对比度
-  monospace字体显示十六进制数据
- 简洁的功能分区
- 工业风格的仪表盘设计

### 5.2 用户体验
- 直观的串口配置界面
- 清晰的通信状态指示
- 实时数据可视化
- 响应式布局
