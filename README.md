# Task Scheduler - Priority Queue Visualization

A visual implementation of a Min-Heap based priority queue for efficient task scheduling.

## 🚀 Features

- **Min-Heap Priority Queue** - O(log n) insertion and extraction
- **Visual Heap Display** - Real-time binary tree visualization
- **Task Prioritization** - 4 priority levels (Critical to Low)
- **Deadline Support** - Automatic priority adjustment for urgent tasks
- **Time Management** - Smart minutes/hours conversion
- **Interactive Controls** - Add, execute, and manage tasks

## 🎯 Priority Levels

| Level | Color          | Description       |
|-------|----------------|-------------------|
| 0     | 🔴 Critical   | Highest priority  |
| 1     | 🟠 High       | Important tasks   |
| 2     | 🟢 Medium     | Normal priority   |
| 3     | 🔵 Low        | Background tasks  |

## 📦 How to Use

1. **Add Task** - Enter name, priority, duration, and optional deadline
2. **Execute** - Process highest priority task first
3. **Auto Schedule** - Load sample tasks for demonstration
4. **Visualize** - Watch the min-heap reorganize in real-time

## 🛠️ Technical Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Algorithm**: Min-Heap with heapify operations
- **UI**: Responsive design with smooth animations

## 📁 Files

- `index.html` - Main application
- `style.css` - Styling and animations
- `script.js` - Min-Heap and scheduler logic

Simply open index.html in a web browser to start using the task scheduler!
