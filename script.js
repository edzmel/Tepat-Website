    (function () {
        const PROJ_KEY = "tepat_projects";
        const USER_KEY = "tepat_users";
        const SESSION_KEY = "tepat_active_user";

        const fetchD = (k) => JSON.parse(localStorage.getItem(k)) || [];
        const saveD = (k, v) => localStorage.setItem(k, JSON.stringify(v));

        const user = localStorage.getItem(SESSION_KEY);
        let path = window.location.pathname.split("/").pop() || "index.html";

        // 1. Session Protection
        const authPages = ["login.html", "signup.html"];
        if (!user && !authPages.includes(path)) window.location.href = "login.html";
        if (user && authPages.includes(path)) window.location.href = "index.html";

        // 2. Authentication
        document.getElementById("signupForm")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const users = fetchD(USER_KEY);
            const name = document.getElementById("regUsername").value;
            if (users.find(u => u.name === name)) return alert("Username already exists!");
            users.push({ name, pass: document.getElementById("regPassword").value });
            saveD(USER_KEY, users);
            window.location.href = "login.html";
        });

        document.getElementById("loginForm")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const users = fetchD(USER_KEY);
            const name = document.getElementById("loginUsername").value;
            const pass = document.getElementById("loginPassword").value;
            if (users.find(u => u.name === name && u.pass === pass)) {
                localStorage.setItem(SESSION_KEY, name);
                window.location.href = "index.html";
            } else { alert("Invalid username or password!"); }
        });

        document.getElementById("logoutBtn")?.addEventListener("click", () => {
            localStorage.removeItem(SESSION_KEY);
            window.location.href = "login.html";
        });

        if (document.getElementById("userGreeting")) {
            document.getElementById("userGreeting").innerText = user || "Guest";
        }

        // 3. Project Creation
        document.getElementById("projectForm")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const projs = fetchD(PROJ_KEY);
            projs.push({
                id: Date.now(),
                owner: user,
                name: document.getElementById("projectName").value,
                date: document.getElementById("projectDate").value,
                prio: document.getElementById("projectPriority").value,
                tasks: [],
                attachments: [] 
            });
            saveD(PROJ_KEY, projs);
            window.location.href = "task.html";
        });

        // 4. File Attachment Logic
        window.attachFile = (pid) => {
            const fileInput = document.getElementById(`file-in-${pid}`);
            const file = fileInput.files[0];
            if (!file) return;

            if (file.size > 2 * 1024 * 1024) return alert("File too large! Max 2MB.");

            const reader = new FileReader();
            reader.onload = function (e) {
                let projs = fetchD(PROJ_KEY);
                const project = projs.find(p => p.id === pid);
                project.attachments.push({
                    name: file.name,
                    data: e.target.result, 
                    type: file.type
                });
                saveD(PROJ_KEY, projs);
                renderTasks();
            };
            reader.readAsDataURL(file);
        };

        window.removeFile = (pid, fileIndex) => {
            if (!confirm("Remove this file?")) return;
            let projs = fetchD(PROJ_KEY);
            projs.find(p => p.id === pid).attachments.splice(fileIndex, 1);
            saveD(PROJ_KEY, projs);
            renderTasks();
        };

        // 5. Task & Project Deletion
        window.deleteProject = (pid) => {
            if (!confirm("Delete this entire project?")) return;
            saveD(PROJ_KEY, fetchD(PROJ_KEY).filter(p => p.id !== pid));
            renderTasks();
        };

        window.addTask = (pid) => {
            const input = document.getElementById(`in-${pid}`);
            if (!input.value.trim()) return;
            let projs = fetchD(PROJ_KEY);
            projs.find(p => p.id === pid).tasks.push({ id: Date.now(), text: input.value, done: false });
            saveD(PROJ_KEY, projs);
            renderTasks();
        };

        window.toggleTask = (pid, tid) => {
            let projs = fetchD(PROJ_KEY);
            const t = projs.find(p => p.id === pid).tasks.find(x => x.id === tid);
            t.done = !t.done;
            saveD(PROJ_KEY, projs);
            renderTasks();
        };

        window.deleteTask = (pid, tid) => {
            if (!confirm("Delete this task?")) return;
            let projs = fetchD(PROJ_KEY);
            const project = projs.find(p => p.id === pid);
            project.tasks = project.tasks.filter(t => t.id !== tid);
            saveD(PROJ_KEY, projs);
            renderTasks();
        };

        // 6. Page Renderers
        
        // NEW: Dashboard Summary Logic
        function renderSummary() {
            const container = document.getElementById("projectSummary");
            if (!container) return;

            const myProjs = fetchD(PROJ_KEY).filter(p => p.owner === user);
            let totalTasks = 0;
            let completedTasks = 0;

            myProjs.forEach(p => {
                totalTasks += p.tasks.length;
                completedTasks += p.tasks.filter(t => t.done).length;
            });

            const pendingTasks = totalTasks - completedTasks;

            container.innerHTML = `
                <div class="stat-card">
                    <h3>${myProjs.length}</h3>
                    <p>Total Projects</p>
                </div>
                <div class="stat-card completed">
                    <h3>${completedTasks}</h3>
                    <p>Tasks Completed</p>
                </div>
                <div class="stat-card pending">
                    <h3>${pendingTasks}</h3>
                    <p>Tasks Pending</p>
                </div>
            `;
        }

        function renderTasks() {
        const container = document.getElementById("foldersContainer");
        if (!container) return;
        const myProjs = fetchD(PROJ_KEY).filter(p => p.owner === user);
        
        // 1. Clear and Render the basic structure
        container.innerHTML = myProjs.length ? "" : "<p class='muted'>No projects yet.</p>";

        myProjs.forEach(p => {
            const doneCount = p.tasks.filter(t => t.done).length;
            const progress = p.tasks.length ? Math.round((doneCount / p.tasks.length) * 100) : 0;
            
            const card = document.createElement("div");
            card.className = "folder";
            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start">
                    <div>
                        <h4 style="margin-bottom: 5px">${p.name}</h4>
                        <span class="badge ${p.prio}">${p.prio}</span>
                    </div>
                    <button class="delete-project-btn" onclick="deleteProject(${p.id})">&times;</button>
                </div>

                <div style="display:flex; justify-content:space-between; margin-top:15px; margin-bottom:5px">
                    <span style="font-size:0.65rem; font-weight:bold; color:var(--text-muted)">PROGRESS</span>
                    <span style="font-size:0.8rem; font-weight:bold; color:var(--accent-primary)">${progress}%</span>
                </div>

                <div class="progress-container">
                    <div id="bar-${p.id}" class="progress-fill"></div>
                </div>
                
                <div style="background:#f8fafc; padding:10px; border-radius:10px; margin:10px 0; border:1px dashed #cbd5e1">
                    <p style="font-size:0.7rem; font-weight:bold; color:var(--text-muted)">ATTACHMENTS (${p.attachments?.length || 0})</p>
                    <div style="display:flex; gap:5px; margin-top:5px">
                        <input type="file" id="file-in-${p.id}" accept=".pdf,.zip" style="font-size:10px; padding:5px">
                        <button class="btn" onclick="attachFile(${p.id})" style="padding:5px 10px; font-size:10px">Upload</button>
                    </div>
                </div>

                <div style="display:flex; gap:5px; margin-top:15px">
                    <input type="text" id="in-${p.id}" placeholder="New task..." style="flex:1">
                    <button class="btn" onclick="addTask(${p.id})" style="padding:8px 12px; font-size:12px">Add</button>
                </div>
                <ul class="task-list">
                    ${p.tasks.map(t => `
                        <li class="task-item ${t.done ? 'completed' : ''}">
                            <div class="task-content">
                                <input type="checkbox" ${t.done ? 'checked' : ''} onclick="toggleTask(${p.id}, ${t.id})">
                                <span>${t.text}</span>
                            </div>
                            <button class="delete-task-btn" onclick="deleteTask(${p.id}, ${t.id})">&times;</button>
                        </li>
                    `).join('')}
                </ul>
            `;
            container.appendChild(card);

            // 2. THE SMOOTHING TRIGGER
            // We wait 10 milliseconds for the element to exist in the DOM, then set the width.
            setTimeout(() => {
                const bar = document.getElementById(`bar-${p.id}`);
                if (bar) bar.style.width = progress + "%";
            }, 10);
        });
    }

        // UPDATED TRIGGER LOGIC
        if (path === "index.html" || path === "") renderSummary();
        if (path === "task.html") renderTasks();

        if (path === "deadline.html") {
            const list = document.getElementById("deadlinePageList");
            const myProjs = fetchD(PROJ_KEY).filter(p => p.owner === user).sort((a,b) => new Date(a.date) - new Date(b.date));
            list.innerHTML = myProjs.length ? myProjs.map(p => `
                <li class="deadline-item ${p.prio}">
                    <div>
                        <strong>${p.name}</strong><br>
                        <small class="muted">${p.prio.toUpperCase()}</small>
                    </div>
                    <span class="muted">${p.date}</span>
                </li>
            `).join('') : "<p class='muted'>No upcoming deadlines.</p>";
        }

        if (path === "priority.html") {
            const searchInput = document.getElementById("prioritySearch");
            
            // 1. Define the rendering function
            function renderPriority(filterText = "") {
                const container = document.getElementById("priorityContainer");
                const myProjs = fetchD(PROJ_KEY).filter(p => p.owner === user);

                const priorityWeight = { "high": 1, "medium": 2, "normal": 3 };

                // Sort by priority first
                myProjs.sort((a, b) => priorityWeight[a.prio] - priorityWeight[b.prio]);

                // Filter by search text
                const filtered = myProjs.filter(p => 
                    p.name.toLowerCase().includes(filterText.toLowerCase())
                );

                container.innerHTML = filtered.length ? filtered.map(p => `
                    <div class="folder">
                        <span class="badge ${p.prio}">${p.prio.toUpperCase()}</span>
                        <h4 style="margin:10px 0">${p.name}</h4>
                        <p class="muted" style="font-size:0.8rem">Project Attachments:</p>
                        <div style="margin-top:10px; display:flex; flex-direction:column; gap:5px">
                            ${p.attachments && p.attachments.length ? p.attachments.map(f => `
                                <a href="${f.data}" download="${f.name}" style="text-decoration:none; color:var(--accent-primary); font-size:0.85rem; background:#f1f5f9; padding:8px; border-radius:8px; display:block">
                                    📥 ${f.name}
                                </a>
                            `).join('') : "<p class='muted' style='font-size:0.7rem'>No files attached.</p>"}
                        </div>
                    </div>
                `).join('') : "<p class='muted'>No matching projects found.</p>";
            }

            // 2. Add Event Listener for typing
            searchInput?.addEventListener("input", (e) => {
                renderPriority(e.target.value);
            });

            // 3. Initial Render
            renderPriority();
        }
    })();