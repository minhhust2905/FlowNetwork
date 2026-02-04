# FlowNetwork2 - Quản Lý Network Nodes Chuyên Nghiệp

![FlowNetwork2](https://img.shields.io/badge/FlowNetwork2-v1.0.0-blue)
![Electron](https://img.shields.io/badge/Electron-28.x-47848F?logo=electron)
![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)

Ứng dụng desktop chuyên nghiệp giúp quản lý và truy cập tài nguyên máy tính thông qua giao diện network nodes trực quan.

## ✨ Tính Năng

### 🎯 Loại Nodes
- **File Node** - Mở tệp tin bất kỳ
- **Folder Node** - Mở thư mục
- **URL Node** - Mở link web trong trình duyệt
- **Application Node** - Khởi chạy ứng dụng
- **Command Node** - Thực thi lệnh dòng lệnh

### 🎨 Giao Diện
- ✅ Kéo thả nodes tự do
- ✅ Kết nối các nodes với nhau
- ✅ Dark/Light mode
- ✅ MiniMap và Controls
- ✅ Lưu/Tải flow dưới dạng JSON
- ✅ Giao diện hiện đại với Tailwind CSS

### ⚡ Thực Thi
- Nhấn nút "Thực thi" trên mỗi node để chạy
- Kết quả được hiển thị ngay lập tức
- Hỗ trợ tất cả các loại tệp và lệnh Windows

## 🚀 Cài Đặt & Chạy

### Yêu Cầu
- Node.js 18+ 
- npm hoặc yarn

### Cài Đặt Dependencies
\`\`\`bash
npm install
\`\`\`

### Chạy Ứng Dụng (Development)
\`\`\`bash
npm run dev
\`\`\`

Lệnh này sẽ:
1. Khởi động Vite dev server (port 5173)
2. Khởi động Electron app
3. Mở DevTools tự động

### Build Production
\`\`\`bash
npm run build
\`\`\`

### Đóng Gói Thành Exe
\`\`\`bash
npm run dist
\`\`\`

File exe sẽ được tạo trong thư mục `release/`

## 📖 Hướng Dẫn Sử Dụng

### 1. Tạo Node Mới
- Nhấn nút **"Thêm Node"** ở góc trên bên trái
- Chọn loại node (File, Folder, URL, Application, Command)
- Điền thông tin:
  - **Tên Node**: Tên hiển thị
  - **Đường dẫn/URL/Lệnh**: Tùy theo loại node
  - **Mô tả**: Mô tả ngắn (tùy chọn)
- Nhấn **"Tạo Node"**

### 2. Kết Nối Nodes
- Kéo từ điểm kết nối (handle) của node này sang node khác
- Tạo flow theo trình tự mong muốn

### 3. Thực Thi Node
- Nhấn nút **"Thực thi"** trên node
- Node sẽ thực hiện hành động tương ứng:
  - File: Mở bằng ứng dụng mặc định
  - Folder: Mở trong File Explorer
  - URL: Mở trong trình duyệt mặc định
  - Application: Chạy ứng dụng
  - Command: Thực thi lệnh

### 4. Lưu & Tải Flow
- **Lưu**: Nhấn nút **"Lưu"** → Chọn vị trí → Lưu file .json
- **Tải**: Nhấn nút **"Tải"** → Chọn file .json đã lưu

### 5. Đổi Theme
- Nhấn biểu tượng **☀️/🌙** để chuyển giữa Light/Dark mode

## 💡 Ví Dụ Sử Dụng

### Workflow Làm Việc
1. Tạo **Folder Node** → Mở thư mục dự án
2. Tạo **Application Node** → Mở VS Code: `code .`
3. Tạo **URL Node** → Mở localhost: `http://localhost:3000`
4. Kết nối các nodes để tạo workflow

### Quản Lý Tài Liệu
1. Tạo các **File Nodes** cho documents quan trọng
2. Tạo **Folder Node** cho thư mục chứa
3. Tổ chức theo categories bằng vị trí trên canvas

### Automation Scripts
1. Tạo **Command Node** → Chạy script
2. Đặt Working Directory
3. Kết nối nhiều commands thành pipeline

## 🛠️ Công Nghệ Sử Dụng

- **Electron** - Desktop app framework
- **React** - UI library
- **TypeScript** - Type safety
- **React Flow** - Node-based UI
- **Zustand** - State management
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **Heroicons** - Icons

## 📁 Cấu Trúc Project

\`\`\`
FlowNetwork2/
├── electron/           # Electron main process
│   ├── main.ts        # Main process entry
│   └── preload.ts     # Preload script
├── src/               # React renderer process
│   ├── components/    # UI components
│   │   ├── CustomNode.tsx
│   │   ├── NodeEditor.tsx
│   │   └── Toolbar.tsx
│   ├── store/         # Zustand store
│   │   └── flowStore.ts
│   ├── types/         # TypeScript types
│   │   └── index.ts
│   ├── App.tsx        # Main app component
│   ├── main.tsx       # React entry point
│   └── index.css      # Global styles
├── dist/              # Built files
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
\`\`\`

## 🎯 Roadmap

- [ ] Export/Import workflows
- [ ] Node templates library
- [ ] Scheduled execution
- [ ] Node grouping/categories
- [ ] Search và filter nodes
- [ ] Keyboard shortcuts
- [ ] Multi-language support
- [ ] Cloud sync (optional)
- [ ] Plugin system

## 📝 Ghi Chú

- Ứng dụng yêu cầu quyền truy cập file system
- Command nodes có thể nguy hiểm - sử dụng cẩn thận
- Nên backup flows quan trọng thường xuyên
- Dark mode được bật mặc định

## 🐛 Báo Lỗi

Nếu gặp vấn đề, vui lòng:
1. Kiểm tra console (Ctrl+Shift+I)
2. Kiểm tra đường dẫn file/folder có đúng không
3. Kiểm tra quyền thực thi lệnh

## 📄 License

MIT License - Tự do sử dụng và chỉnh sửa

## 👨‍💻 Phát Triển

\`\`\`bash
# Install dependencies
npm install

# Run development
npm run dev

# Build for production
npm run build

# Package as executable
npm run dist
\`\`\`

---

**FlowNetwork2** - Quản lý tài nguyên máy tính một cách chuyên nghiệp và trực quan! 🚀
