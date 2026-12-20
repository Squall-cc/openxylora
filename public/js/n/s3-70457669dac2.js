
        let current = 'gn-math';

        document.querySelectorAll('.tab').forEach(button => {
            button.onclick = () => {
                document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
                button.classList.add('active');

                current = button.dataset.tab;

                document.querySelectorAll('.section').forEach(section => {
                    section.classList.remove('active');
                });

                document.getElementById(current).classList.add('active');

                document.getElementById('search').value = '';
                update();
            };
        });

        document.getElementById('search').oninput = update;

        function update() {
            const searchTerm = document.getElementById('search').value.toLowerCase().trim();
            const searchQuery = XyloraRot16.encode(searchTerm);
            const section = document.getElementById(current);

            let shownCount = 0;

            section.querySelectorAll('.tile').forEach(card => {
                const matchesQuery =
                    !searchQuery ||
                    card.dataset.title.toLowerCase().includes(searchQuery) ||
                    card.querySelector('.tile-foot [aria-label]')?.getAttribute('aria-label').toLowerCase().includes(searchTerm);

                card.style.display = matchesQuery ? '' : 'none';

                if (matchesQuery) {
                    shownCount++;
                }
            });

            const loading = current === 'luminsdk' && section.querySelector('#luminsdk-status').textContent.trim();
            section.querySelector('.empty').style.display = shownCount || loading ? 'none' : 'block';
            const count = document.getElementById('count');
            const label = shownCount + ' items';
            count.textContent = label;
            count.setAttribute('aria-label', label);
            count.classList.remove('rot16-label');
        }

        update();

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const card = entry.target;
                    const backgroundImage = card.dataset.bg;

                    if (backgroundImage) {
                        const image = new Image();
                        const backgroundUrl = new URL(backgroundImage, document.baseURI).href;
                        image.src = backgroundUrl;
                        image.onload = () => {
                            card.querySelector('.tile-img')
                                .style.setProperty('--thumb', `url("${backgroundUrl}")`);
                        };
                    }

                    observer.unobserve(card);
                }
            });
        }, { rootMargin: '600px' });

        document.querySelectorAll('.tile[data-bg]').forEach(card => {
            observer.observe(card);
        });
    