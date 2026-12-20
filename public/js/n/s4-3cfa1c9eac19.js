
        window.addEventListener("message", (event) => {
            if (!event.data || event.data.type !== "online-users") return;

            const element = document.getElementById("online-count");
            if (element) element.textContent = event.data.count;
        });
    