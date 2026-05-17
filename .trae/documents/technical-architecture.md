# Modbus RTU网关配置工具 - 技术架构文档

## 1. 技术栈选型

### 1.1 前端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18+ | UI框架 |
| TypeScript | 5+ | 类型安全 |
| Vite | 5+ | 构建工具 |
| Web Serial API | - | 串口通信 |
| Tailwind CSS | 3+ | 样式框架 |

### 1.2 后端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 18+ | 运行环境 |
| Express | 4+ | Web框架 |
| better-sqlite3 | 9+ | SQLite驱动 |
| cors | 2+ | 跨域支持 |

## 2. 系统架构

```mermaid
graph TD
    subgraph "浏览器端 (Chrome)"
        A[React UI] --> B[Web Serial API]
        B --> C[Modbus RTU协议处理]
        C --> D[数据解析与展示]
        D --> E[HTTP POST]
    end
    
    subgraph "Node.js后端"
        E --> F[Express API]
        F --> G[SQLite数据库]
        F --> H[日志转发]
    end
    
    subgraph "物理设备"
        B --> I[串口设备 /dev/ttyUSB0 / COMx]
    end
```

## 3. 前端架构设计

### 3.1 目录结构
```
src/
├── serial/
│   ├── protocol.ts       # Modbus协议处理
│   └── serialManager.ts  # Web Serial API封装
├── components/
│   ├── Dashboard.tsx     # 数据仪表盘
│   ├── SerialConfig.tsx  # 串口配置
│   └── CommandPanel.tsx  # 命令发送面板
├── types/
│   └── index.ts          # TypeScript类型定义
├── hooks/
│   └── useSerial.ts      # 串口通信Hook
├── App.tsx
└── main.tsx
```

### 3.2 核心模块设计

#### 3.2.1 Modbus协议模块 (protocol.ts)
- CRC16校验计算函数
- Modbus RTU报文组包函数
- 报文解析函数
- 数据转换函数

#### 3.2.2 串口管理模块 (serialManager.ts)
- Web Serial API封装
- 串口连接管理
- 数据收发处理
- 错误处理

#### 3.2.3 仪表盘组件 (Dashboard.tsx)
- 实时数据展示
- 数据可视化
- 历史数据曲线

## 4. 后端架构设计

### 4.1 目录结构
```
server/
├── db.ts                # SQLite数据库连接
├── routes/
│   └── data.ts          # 数据接收API路由
├── middleware/
│   └── logger.ts        # 日志中间件
├── server.ts            # 服务入口
└── package.json
```

### 4.2 数据库设计

#### 4.2.1 数据表结构
```sql
CREATE TABLE device_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER NOT NULL,
    register_address INTEGER NOT NULL,
    value REAL NOT NULL,
    data_type TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE serial_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    baud_rate INTEGER NOT NULL,
    data_bits INTEGER NOT NULL,
    stop_bits INTEGER NOT NULL,
    parity TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    hex_data TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 5. API接口设计

### 5.1 数据接收接口
```
POST /api/data
Content-Type: application/json

Request:
{
    "deviceId": number,
    "registerAddress": number,
    "value": number,
    "dataType": string,
    "rawHex": string
}

Response:
{
    "success": true,
    "id": number
}
```

### 5.2 历史数据查询接口
```
GET /api/data?limit=100&deviceId=1

Response:
{
    "data": [...],
    "total": number
}
```

## 6. Modbus RTU协议规范

### 6.1 报文格式
```
| 从站地址 | 功能码 | 数据 | CRC16校验 |
|  1字节   |  1字节 | N字节 |   2字节   |
```

### 6.2 常用功能码
- `0x03`: 读取保持寄存器
- `0x06`: 写单个寄存器
- `0x10`: 写多个寄存器

### 6.3 CRC16算法
- 多项式: 0xA001
- 初始值: 0xFFFF
- 输入反转: 是
- 输出反转: 是

## 7. 通信流程

### 7.1 读取保持寄存器流程
```
1. 用户配置串口参数
2. 连接串口设备
3. 构建Modbus请求报文 (0x03功能码)
4. 计算CRC16并附加到报文
5. 通过串口发送报文
6. 接收设备响应
7. 验证CRC16校验
8. 解析响应数据
9. 显示在仪表盘
10. POST数据到后端存储
```
