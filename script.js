// MinHeap implementation for task scheduling
class MinHeap {
    constructor() {
        this.heap = [];
    }
    
    // Get index of parent, left child, and right child
    getParentIndex(i) { return Math.floor((i-1)/2); }
    getLeftChildIndex(i) { return 2*i + 1; }
    getRightChildIndex(i) { return 2*i + 2; }
    
    // Check if node has parent, left child, or right child
    hasParent(i) { return this.getParentIndex(i) >= 0; }
    hasLeftChild(i) { return this.getLeftChildIndex(i) < this.heap.length; }
    hasRightChild(i) { return this.getRightChildIndex(i) < this.heap.length; }
    
    // Get parent, left child, or right child
    parent(i) { return this.heap[this.getParentIndex(i)]; }
    leftChild(i) { return this.heap[this.getLeftChildIndex(i)]; }
    rightChild(i) { return this.heap[this.getRightChildIndex(i)]; }
    
    // Swap two elements in the heap
    swap(i, j) {
        [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
    }
    
    // Add a new task to the heap
    add(task) {
        this.heap.push(task);
        this.heapifyUp();
    }
    
    // Remove and return the highest priority task (min value)
    poll() {
        if (this.heap.length === 0) return null;
        const task = this.heap[0];
        this.heap[0] = this.heap[this.heap.length - 1];
        this.heap.pop();
        this.heapifyDown();
        return task;
    }
    
    // Return the highest priority task without removing it
    peek() {
        return this.heap.length > 0 ? this.heap[0] : null;
    }
    
    // Return the size of the heap
    size() {
        return this.heap.length;
    }
    
    // Check if heap is empty
    isEmpty() {
        return this.heap.length === 0;
    }
    
    // Maintain heap property after adding an element
    heapifyUp() {
        let index = this.heap.length - 1;
        while (this.hasParent(index) && this.parent(index).priority > this.heap[index].priority) {
            this.swap(this.getParentIndex(index), index);
            index = this.getParentIndex(index);
        }
    }
    
    // Maintain heap property after removing the root
    heapifyDown() {
        let index = 0;
        while (this.hasLeftChild(index)) {
            let smallerChildIndex = this.getLeftChildIndex(index);
            if (this.hasRightChild(index) && this.rightChild(index).priority < this.leftChild(index).priority) {
                smallerChildIndex = this.getRightChildIndex(index);
            }
            
            if (this.heap[index].priority < this.heap[smallerChildIndex].priority) {
                break;
            } else {
                this.swap(index, smallerChildIndex);
            }
            index = smallerChildIndex;
        }
    }
    
    // Get the heap as an array (for visualization)
    getHeapArray() {
        return [...this.heap];
    }
}

// Task Scheduler class with deadline support
class TaskScheduler {
    constructor() {
        this.heap = new MinHeap();
        this.taskCounter = 1;
        this.executedTasks = 0;
        this.isExecuting = false;
        this.totalScheduledTime = 0;
        this.currentExecutionStart = null;
        this.executionTimer = null;
    }

    // Format time display - convert minutes to hours if > 60
    formatTime(minutes) {
        if (minutes < 60) {
            return `${minutes}m`;
        } else {
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            if (remainingMinutes === 0) {
                return `${hours}h`;
            } else {
                return `${hours}h ${remainingMinutes}m`;
            }
        }
    }

    // Format time for short display (used in heap nodes)
    formatTimeShort(minutes) {
        if (minutes < 60) {
            return `${minutes}m`;
        } else {
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            return remainingMinutes === 0 ? `${hours}h` : `${hours}h${remainingMinutes}m`;
        }
    }

    // Calculate time until deadline
    getTimeUntilDeadline(deadline) {
        if (!deadline) return null;
        const now = new Date();
        const deadlineDate = new Date(deadline);
        return deadlineDate - now;
    }

    // Format deadline display
    formatDeadline(deadline) {
        if (!deadline) return 'No deadline';
        
        const timeUntil = this.getTimeUntilDeadline(deadline);
        const deadlineDate = new Date(deadline);
        
        if (timeUntil < 0) {
            return '<span class="deadline-warning">⚠️ Overdue</span>';
        } else if (timeUntil < 30 * 60 * 1000) { // 30 minutes
            return `<span class="deadline-approaching">⚠️ ${Math.ceil(timeUntil / (60 * 1000))}m</span>`;
        } else if (timeUntil < 24 * 60 * 60 * 1000) { // 24 hours
            const hours = Math.ceil(timeUntil / (60 * 60 * 1000));
            return `<span class="deadline-normal">${hours}h</span>`;
        } else {
            const days = Math.ceil(timeUntil / (24 * 60 * 60 * 1000));
            return `<span class="deadline-normal">${days}d</span>`;
        }
    }

    // Add a new task to the scheduler
    addTask(name, priority, duration, deadline = null) {
        // Calculate effective priority (may be adjusted based on deadline)
        let effectivePriority = parseInt(priority);
        
        // Adjust priority based on deadline urgency
        if (deadline) {
            const timeUntilDeadline = this.getTimeUntilDeadline(deadline);
            if (timeUntilDeadline < 60 * 60 * 1000) { // 1 hour
                effectivePriority = Math.max(0, effectivePriority - 1); // Boost priority
            } else if (timeUntilDeadline < 0) { // Overdue
                effectivePriority = 0; // Highest priority
            }
        }

        const task = {
            id: this.taskCounter++,
            name: name,
            priority: effectivePriority,
            originalPriority: parseInt(priority),
            duration: parseInt(duration),
            deadline: deadline,
            added: new Date(),
            remainingTime: parseInt(duration) * 60 * 1000 // Convert minutes to milliseconds
        };
        
        this.heap.add(task);
        this.totalScheduledTime += parseInt(duration);
        this.updateDisplay();
        
        const formattedTime = this.formatTime(duration);
        const deadlineInfo = deadline ? `, Deadline: ${new Date(deadline).toLocaleString()}` : '';
        this.addLog(`Added: ${name} (Priority: ${priority}${deadline ? '→' + effectivePriority : ''}, Duration: ${formattedTime}${deadlineInfo})`, 'info');
    }

    // Execute the next task
    async executeNextTask() {
        if (this.heap.isEmpty()) {
            this.addLog('No tasks to execute', 'info');
            return;
        }
        
        if (this.isExecuting) {
            this.addLog('Already executing a task', 'info');
            return;
        }
        
        this.isExecuting = true;
        const task = this.heap.poll();
        this.currentExecutionStart = new Date();
        
        // Update UI to show executing task
        this.updateDisplay();
        this.highlightExecutingTask(task.id);
        
        const formattedTime = this.formatTime(task.duration);
        const deadlineInfo = task.deadline ? `, Deadline: ${new Date(task.deadline).toLocaleString()}` : '';
        this.addLog(`Executing: ${task.name} (Priority: ${task.originalPriority}, Duration: ${formattedTime}${deadlineInfo})`, 'success');
        
        // Calculate execution time (1 second = 1 minute for simulation)
        const executionTime = Math.min(task.duration * 1000, 10000); // Max 10 seconds for simulation
        
        // Start progress tracking
        this.startProgressTracking(task, executionTime);
        
        // Simulate task execution with delay
        await this.delay(executionTime);
        
        this.stopProgressTracking();
        this.executedTasks++;
        this.isExecuting = false;
        this.currentExecutionStart = null;
        
        const formattedCompletedTime = this.formatTime(task.duration);
        const deadlineStatus = task.deadline ? this.getTimeUntilDeadline(task.deadline) < 0 ? ' (OVERDUE!)' : ' (met deadline)' : '';
        this.addLog(`Completed: ${task.name} after ${formattedCompletedTime}${deadlineStatus}`, 'success');
        this.updateDisplay();
    }

    // Start tracking execution progress
    startProgressTracking(task, executionTime) {
        const startTime = Date.now();
        const updateProgress = () => {
            if (!this.isExecuting) return;
            
            const elapsed = Date.now() - startTime;
            const progress = Math.min((elapsed / executionTime) * 100, 100);
            const remainingSeconds = Math.ceil((executionTime - elapsed) / 1000);
            
            // Update progress bar
            const progressBar = document.querySelector('.progress-fill');
            if (progressBar) {
                progressBar.style.width = `${progress}%`;
            }
            
            // Update ETA display
            const etaDisplay = document.querySelector('.eta-display');
            if (etaDisplay) {
                etaDisplay.textContent = `ETA: ${remainingSeconds}s`;
            }
            
            if (progress < 100) {
                this.executionTimer = setTimeout(updateProgress, 100);
            }
        };
        
        updateProgress();
    }
    
    // Stop progress tracking
    stopProgressTracking() {
        if (this.executionTimer) {
            clearTimeout(this.executionTimer);
            this.executionTimer = null;
        }
        
        // Reset progress bar
        const progressBar = document.querySelector('.progress-fill');
        if (progressBar) {
            progressBar.style.width = '0%';
        }
        
        const etaDisplay = document.querySelector('.eta-display');
        if (etaDisplay) {
            etaDisplay.textContent = '';
        }
    }
    
    // Clear all tasks
    clearTasks() {
        this.heap = new MinHeap();
        this.stopProgressTracking();
        this.isExecuting = false;
        this.totalScheduledTime = 0;
        this.updateDisplay();
        this.addLog('All tasks cleared', 'info');
    }
    
    // Auto-schedule sample tasks with deadlines
    autoSchedule() {
        const now = new Date();
        const sampleTasks = [
            { 
                name: "System Backup", 
                priority: 1, 
                duration: 90,
                deadline: new Date(now.getTime() + 2 * 60 * 60 * 1000) // 2 hours from now
            },
            { 
                name: "Data Processing", 
                priority: 2, 
                duration: 45,
                deadline: null
            },
            { 
                name: "Emergency Patch", 
                priority: 0, 
                duration: 5,
                deadline: new Date(now.getTime() + 30 * 60 * 1000) // 30 minutes from now
            },
            { 
                name: "Report Generation", 
                priority: 3, 
                duration: 120,
                deadline: new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 hours from now
            },
            { 
                name: "Security Scan", 
                priority: 1, 
                duration: 75,
                deadline: new Date(now.getTime() - 60 * 60 * 1000) // 1 hour ago (overdue)
            }
        ];
        
        sampleTasks.forEach(task => {
            this.addTask(
                task.name, 
                task.priority, 
                task.duration, 
                task.deadline ? task.deadline.toISOString().slice(0, 16) : null
            );
        });
        
        this.addLog('Auto-scheduled 5 sample tasks with various deadlines', 'info');
    }
    
    // Utility function for delay
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    // Highlight currently executing task
    highlightExecutingTask(taskId) {
        const taskElements = document.querySelectorAll('.task-item');
        taskElements.forEach(taskEl => {
            if (parseInt(taskEl.dataset.taskId) === taskId) {
                taskEl.classList.add('executing');
            } else {
                taskEl.classList.remove('executing');
            }
        });
    }
    
    // Add log entry
    addLog(message, type = 'info') {
        const logContainer = document.getElementById('logContainer');
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${type}`;
        logEntry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
        logContainer.appendChild(logEntry);
        logContainer.scrollTop = logContainer.scrollHeight;
    }
    
    // Update the visual display
    updateDisplay() {
        this.updateTaskList();
        this.updateHeapVisualization();
        this.updateStats();
    }
    
    // Update the task list display
    updateTaskList() {
        const tasksContainer = document.getElementById('tasksContainer');
        const heapArray = this.heap.getHeapArray();
        
        tasksContainer.innerHTML = '';
        
        if (heapArray.length === 0) {
            tasksContainer.innerHTML = '<div class="task-item">No pending tasks</div>';
            return;
        }
        
        heapArray.forEach(task => {
            const taskElement = document.createElement('div');
            taskElement.className = 'task-item';
            taskElement.dataset.taskId = task.id;
            
            const priorityClass = `priority-${task.priority}`;
            const priorityNames = ['Critical', 'High', 'Medium', 'Low'];
            const formattedTime = this.formatTime(task.duration);
            const deadlineDisplay = this.formatDeadline(task.deadline);
            
            taskElement.innerHTML = `
                <div class="task-info">
                    <div class="task-name">${task.name}</div>
                    <div class="task-priority ${priorityClass}">${priorityNames[task.originalPriority]} (${task.originalPriority}${task.priority !== task.originalPriority ? '→' + task.priority : ''})</div>
                    <div class="time-display">Duration: ${formattedTime}</div>
                    <div class="deadline-display">${deadlineDisplay}</div>
                </div>
                <div class="task-status">
                    ${this.isExecuting && task.id === this.heap.peek()?.id ? `
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: 0%"></div>
                        </div>
                        <div class="eta-display"></div>
                    ` : ''}
                </div>
            `;
            
            tasksContainer.appendChild(taskElement);
        });
    }
    
    // Update the heap visualization
    updateHeapVisualization() {
        const heapVisualization = document.getElementById('heapVisualization');
        const heapArray = this.heap.getHeapArray();
        
        heapVisualization.innerHTML = '';
        
        if (heapArray.length === 0) {
            heapVisualization.innerHTML = '<div class="empty-heap">Heap is empty</div>';
            return;
        }
        
        // Calculate tree structure
        const levels = [];
        let level = 0;
        let count = 0;
        
        while (count < heapArray.length) {
            const levelSize = Math.pow(2, level);
            const levelTasks = [];
            
            for (let i = 0; i < levelSize && count < heapArray.length; i++) {
                levelTasks.push(heapArray[count++]);
            }
            
            levels.push(levelTasks);
            level++;
        }
        
        // Create visual representation
        levels.forEach((levelTasks, levelIndex) => {
            const levelElement = document.createElement('div');
            levelElement.className = 'heap-level';
            
            levelTasks.forEach(task => {
                const nodeElement = document.createElement('div');
                nodeElement.className = `heap-node priority-${task.priority}`;
                const formattedTime = this.formatTimeShort(task.duration);
                
                nodeElement.innerHTML = `
                    <div class="node-priority">${task.priority}</div>
                    <div class="node-name">${task.name}</div>
                    <div class="time-display">${formattedTime}</div>
                `;
                levelElement.appendChild(nodeElement);
            });
            
            heapVisualization.appendChild(levelElement);
        });
    }
    
    // Update statistics
    updateStats() {
        document.getElementById('totalTasks').textContent = this.taskCounter - 1;
        document.getElementById('executedTasks').textContent = this.executedTasks;
        document.getElementById('pendingTasks').textContent = this.heap.size();
        
        // Format total time with hour conversion
        const totalTimeElement = document.getElementById('totalTime');
        totalTimeElement.textContent = this.formatTime(this.totalScheduledTime);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Initialize help section toggle first
    const toggleHelpBtn = document.getElementById('toggleHelp');
    const theoryContent = document.getElementById('theoryContent');
    const helpSection = document.querySelector('.help-section');
    
    let isHelpVisible = false;
    
    if (toggleHelpBtn && theoryContent) {
        toggleHelpBtn.addEventListener('click', function() {
            isHelpVisible = !isHelpVisible;
            
            if (isHelpVisible) {
                theoryContent.style.display = 'grid';
                helpSection.classList.add('expanded');
                toggleHelpBtn.textContent = 'Hide Theory';
                toggleHelpBtn.style.background = '#f44336';
            } else {
                theoryContent.style.display = 'none';
                helpSection.classList.remove('expanded');
                toggleHelpBtn.textContent = 'Show Theory';
                toggleHelpBtn.style.background = '#2196F3';
            }
        });
        
        // Optional: Click on header to toggle as well
        const helpHeader = document.querySelector('.help-header');
        if (helpHeader) {
            helpHeader.addEventListener('click', function(e) {
                if (e.target !== toggleHelpBtn) {
                    toggleHelpBtn.click();
                }
            });
        }
    }
    
    // Initialize the scheduler
    const scheduler = new TaskScheduler();
    
    // Set up event listeners
    document.getElementById('addTaskBtn').addEventListener('click', function() {
        const name = document.getElementById('taskName').value || `Task ${scheduler.taskCounter}`;
        const priority = document.getElementById('taskPriority').value;
        const duration = document.getElementById('taskDuration').value;
        const deadline = document.getElementById('taskDeadline').value;
        
        if (duration < 1 || duration > 1440) {
            alert('Please enter a duration between 1 and 1440 minutes (24 hours)');
            return;
        }
        
        scheduler.addTask(name, priority, duration, deadline || null);
        
        // Auto-increment task name
        if (document.getElementById('taskName').value.startsWith('Task ')) {
            document.getElementById('taskName').value = `Task ${scheduler.taskCounter}`;
        }
        
        // Clear deadline field
        document.getElementById('taskDeadline').value = '';
    });
    
    document.getElementById('executeTaskBtn').addEventListener('click', function() {
        scheduler.executeNextTask();
    });
    
    document.getElementById('clearTasksBtn').addEventListener('click', function() {
        scheduler.clearTasks();
    });
    
    document.getElementById('autoScheduleBtn').addEventListener('click', function() {
        scheduler.autoSchedule();
    });
    
    // Allow Enter key to add task
    document.getElementById('taskName').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            document.getElementById('addTaskBtn').click();
        }
    });

    // Set minimum datetime for deadline to current time
    const now = new Date();
    const nowFormatted = now.toISOString().slice(0, 16);
    document.getElementById('taskDeadline').min = nowFormatted;
    
    // Initialize display
    scheduler.updateDisplay();
    scheduler.addLog('Task Scheduler initialized - All times in minutes', 'info');
});