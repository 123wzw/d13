# Modbus RTU 网关配置工具

一个运行在 Chrome 浏览器上的 Modbus RTU 网关配置工具，通过 Web Serial API 直接连接物理串口设备。

## 功能特性

### 前端功能
- **串口配置**: 支持波特率(1200-115200)、数据位(7/8)、停止位(1/2)、校验位(None/Even/Odd)
- **Modbus 通信**: 支持 0x03 功能码读取保持寄存器，自动计算 CRC16 校验
- **实时仪表盘**: 显示温度、电压、电流、湿度等数据，支持数据趋势图表
- **通信日志**: 实时显示串口收发的十六进制数据和日志信息

### 后端功能
- **RESTful API**: 接收前端数据并存储到 SQLite 数据库
- **数据持久化**: 设备数据、串口配置、通信日志永久存储
- **CORS 支持**: 跨域请求支持

## 技术栈

### 前端
- React 18 + TypeScript
- Vite (构建工具)
- Tailwind CSS (样式)
- Recharts (图表)
- Web Serial API

### 后端
- Node.js + Express
- better-sqlite3 (SQLite 驱动)
- CORS 中间件

## 项目结构

```
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx      # 实时仪表盘
│   │   ├── ModbusPanel.tsx    # Modbus 命令面板
│   │   ├── SerialConfig.tsx   # 串口配置
│   │   └── SerialConsole.tsx  # 通信日志
│   ├── hooks/
│   │   └── useSerial.ts       # 串口通信 Hook
│   ├── serial/
│   │   └── protocol.ts        # Modbus 协议处理 (CRC16/报文组包/解析)
│   ├── types/
│   │   └── index.ts           # TypeScript 类型定义
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── server/
│   ├── routes/
│   │   └── data.js            # 数据 API 路由
│   ├── db.js                  # SQLite 数据库连接
│   ├── server.js              # 服务入口
│   └── package.json
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## 快速开始

### 前端运行

```bash
# 安装依赖
npm install

# 启动开发服务器 (端口 3000)
npm run dev

# 构建生产版本
npm run build
```

### 后端运行

```bash
# 进入 server 目录
cd server

# 安装依赖
npm install

# 启动服务 (端口 3001)
npm start
```

## 使用说明

### 1. 连接串口
- 打开 Chrome 浏览器访问 http://localhost:3000
- 在左侧配置串口参数（波特率、数据位等）
- 点击"连接串口"按钮，在弹窗中选择对应的串口设备
  - Windows: COM1, COM2, COM3 等
  - Linux/Mac: /dev/ttyUSB0, /dev/tty.usbserial 等

### 2. 发送 Modbus 命令
- 配置从站地址（默认为 1）
- 设置起始寄存器地址
- 设置要读取的寄存器数量
- 点击"发送命令"按钮

### 3. 查看数据
- 仪表盘会实时显示解析后的传感器数据
- 通信日志面板显示原始十六进制数据
- 数据会自动发送到后端服务存储

## Modbus RTU 协议

### 报文格式
```
| 从站地址 | 功能码 | 数据 | CRC16 校验 |
|  1 字节  | 1 字节 | N 字节 |   2 字节   |
```

### 支持的功能码
- `0x03`: 读取保持寄存器

### CRC16 算法
- 多项式: 0xA001
- 初始值: 0xFFFF
- 输入/输出反转: 是

## API 接口

### 健康检查
```
GET /api/health
```

### 保存设备数据
```
POST /api/data
Content-Type: application/json

{
  "deviceId": 1,
  "registerAddress": 0,
  "value": 25.5,
  "dataType": "temperature",
  "rawHex": "01 03 04 00 FF 00 00"
}
```

### 查询设备数据
```
GET /api/data?limit=100&deviceId=1
```

## 浏览器要求

- Chrome 89+ (支持 Web Serial API)
- 需要 HTTPS 或 localhost 环境

## 注意事项

1. 确保串口设备驱动已正确安装
2. 串口参数必须与设备配置一致
3. 后端服务运行在端口 3001，确保端口未被占用
4. 数据库文件会自动创建在 server/modbus.db

## License

MIT
