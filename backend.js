document.addEventListener("DOMContentLoaded", () => {
  const apiUrl = "http://localhost:3000";
  let tasks = [];
  let taskToDeleteId = null;
  const columns = [
    { id: "leads", title: "Leads" },
    { id: "contacted", title: "Contacted" },
    { id: "in-discussion", title: "In Discussion" },
    { id: "fixed", title: "Fixed!" },
    { id: "archived", title: "Archived/Done" },
  ];

  const loadTasks = async () => {
    try {
      const response = await fetch(`${apiUrl}/tasks`);
      if (!response.ok) throw new Error("Gagal mengambil data tugas");
      tasks = await response.json();
      renderBoard();
    } catch (error) {
      console.error("Error saat memuat tugas:", error);
      alert("Gagal terhubung ke server. Pastikan server backend Anda sudah berjalan.");
    }
  };

  const kanbanBoard = document.getElementById("kanbanBoard");

  const createTaskCard = (task) => {
    const card = document.createElement("div");
    card.className = "task-card group relative bg-slate-800 p-4 rounded-lg shadow-md mb-4 cursor-pointer hover:bg-slate-700 transition-colors";
    card.draggable = true;
    card.dataset.taskId = task.id;

    const priorityColors = { Tinggi: "🔴", Sedang: "🟡", Rendah: "⚪" };
    const deadline = new Date(task.deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isNearDeadline = (deadline.getTime() - today.getTime()) / (1000 * 3600 * 24) <= 2;
    const deadlineColor = isNearDeadline ? "text-red-400" : "text-slate-400";

    card.innerHTML = `
      <h4 class="font-bold text-base mb-2">${task.title}</h4>
      <div class="text-xs text-slate-400 space-y-2">
        <p><strong>PIC:</strong> ${task.pic}</p>
        <p class="${deadlineColor}"><strong>Deadline:</strong> ${task.deadline}</p>
        <div class="flex justify-between items-center">
          <span class="inline-block bg-slate-700 rounded-full px-2 py-0.5 text-xs font-semibold">${task.category}</span>
          <span title="Prioritas: ${task.priority}">${priorityColors[task.priority]}</span>
        </div>
      </div>
      <div class="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button class="delete-task-btn text-xs text-red-500 hover:text-red-400 p-1" data-task-id="${task.id}">✖</button>
      </div>
    `;
    card.addEventListener("click", (e) => {
      if (!e.target.classList.contains("delete-task-btn")) {
        showModal(task);
      }
    });
    return card;
  };

  const renderBoard = () => {
    kanbanBoard.innerHTML = "";
    const picFilter = document.getElementById("filterPic");
    const currentPicValue = picFilter.value;
    const pics = [...new Set(tasks.map((t) => t.pic))];
    picFilter.innerHTML = '<option value="all">Semua PIC</option>';
    pics.forEach((pic) => {
      const option = document.createElement("option");
      option.value = pic;
      option.textContent = pic;
      picFilter.appendChild(option);
    });
    picFilter.value = currentPicValue;

    const selectedPic = document.getElementById("filterPic").value;
    const selectedPriority = document.getElementById("filterPriority").value;
    const filteredTasks = tasks.filter((task) => {
      const picMatch = selectedPic === "all" || task.pic === selectedPic;
      const priorityMatch = selectedPriority === "all" || task.priority === selectedPriority;
      return picMatch && priorityMatch;
    });

    columns.forEach((column) => {
      const columnEl = document.createElement("div");
      columnEl.className = "kanban-column bg-slate-800/50 rounded-lg p-4";
      columnEl.dataset.columnId = column.id;
      const tasksInColumn = filteredTasks.filter((task) => task.column === column.id);
      columnEl.innerHTML = `<h3 class="font-bold text-lg mb-4 text-sky-400 border-b-2 border-sky-400/50 pb-2">${column.title} <span class="text-sm text-slate-400">${tasksInColumn.length}</span></h3><div class="tasks space-y-4" data-column-id="${column.id}"></div>`;
      const tasksContainer = columnEl.querySelector(".tasks");
      tasksInColumn.forEach((task) => {
        tasksContainer.appendChild(createTaskCard(task));
      });
      kanbanBoard.appendChild(columnEl);
    });
    addDragAndDropListeners();
  };

  const taskModal = document.getElementById("taskModal");
  const addTaskBtn = document.getElementById("addTaskBtn");
  const cancelBtn = document.getElementById("cancelBtn");
  const taskForm = document.getElementById("taskForm");
  const modalTitle = document.getElementById("modalTitle");

  const showModal = (task = null) => {
    taskForm.reset();
    if (task) {
      modalTitle.textContent = "Edit Tugas";
      document.getElementById("taskId").value = task.id;
      document.getElementById("taskTitle").value = task.title;
      document.getElementById("taskPic").value = task.pic;
      document.getElementById("taskDeadline").value = task.deadline;
      document.getElementById("taskCategory").value = task.category;
      document.getElementById("taskPriority").value = task.priority;
    } else {
      modalTitle.textContent = "Tambah Tugas Baru";
      document.getElementById("taskId").value = "";
    }
    taskModal.classList.remove("hidden");
    taskModal.classList.add("flex");
  };
  const hideModal = () => {
    taskModal.classList.add("hidden");
    taskModal.classList.remove("flex");
  };

  addTaskBtn.addEventListener("click", () => showModal());
  cancelBtn.addEventListener("click", hideModal);
  taskModal.addEventListener("click", (e) => {
    if (e.target === taskModal) hideModal();
  });

  taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("taskId").value;
    const taskData = {
      title: document.getElementById("taskTitle").value,
      pic: document.getElementById("taskPic").value,
      deadline: document.getElementById("taskDeadline").value,
      category: document.getElementById("taskCategory").value,
      priority: document.getElementById("taskPriority").value,
    };

    let url = `${apiUrl}/tasks`;
    let method = "POST";

    if (id) {
      url += `/${id}`;
      method = "PUT";
    }

    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData),
      });
      if (!response.ok) throw new Error("Gagal menyimpan tugas");

      hideModal();
      loadTasks();
    } catch (error) {
      console.error("Error saat submit form:", error);
      alert("Gagal menyimpan tugas. Periksa koneksi ke server.");
    }
  });

  const deleteConfirmModal = document.getElementById("deleteConfirmModal");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const showDeleteModal = (taskId) => {
    taskToDeleteId = taskId;
    deleteConfirmModal.classList.remove("hidden");
    deleteConfirmModal.classList.add("flex");
  };
  const hideDeleteModal = () => {
    taskToDeleteId = null;
    deleteConfirmModal.classList.add("hidden");
    deleteConfirmModal.classList.remove("flex");
  };

  cancelDeleteBtn.addEventListener("click", hideDeleteModal);

  confirmDeleteBtn.addEventListener("click", async () => {
    if (taskToDeleteId) {
      try {
        const response = await fetch(`${apiUrl}/tasks/${taskToDeleteId}`, { method: "DELETE" });
        if (!response.ok) throw new Error("Gagal menghapus tugas");

        hideDeleteModal();
        loadTasks();
      } catch (error) {
        console.error("Error saat menghapus:", error);
        alert("Gagal menghapus tugas. Periksa koneksi ke server.");
      }
    }
  });

  const addDragAndDropListeners = () => {
    document.querySelectorAll(".tasks").forEach((container) => {
      container.addEventListener("dragover", (e) => {
        e.preventDefault();
        container.classList.add("drag-over");
      });
      container.addEventListener("dragleave", (e) => {
        container.classList.remove("drag-over");
      });
      container.addEventListener("drop", async (e) => {
        e.preventDefault();
        container.classList.remove("drag-over");
        const taskId = e.dataTransfer.getData("text/plain");
        const targetColumnId = container.dataset.columnId;

        const task = tasks.find((t) => t.id == taskId);
        if (task && task.column !== targetColumnId) {
          try {
            const response = await fetch(`${apiUrl}/tasks/${taskId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ column: targetColumnId }),
            });
            if (!response.ok) throw new Error("Gagal memindahkan tugas");
            loadTasks();
          } catch (error) {
            console.error("Error saat drop:", error);
          }
        }
      });
    });

    document.querySelectorAll(".task-card").forEach((card) => {
      card.addEventListener("dragstart", (e) => {
        card.classList.add("dragging");
        e.dataTransfer.setData("text/plain", card.dataset.taskId);
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
      });
    });

    document.querySelectorAll(".delete-task-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const taskId = btn.dataset.taskId;
        showDeleteModal(taskId);
      });
    });
  };

  document.getElementById("filterPic").addEventListener("change", renderBoard);
  document.getElementById("filterPriority").addEventListener("change", renderBoard);

  loadTasks();
});