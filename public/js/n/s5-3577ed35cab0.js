
        const canvas = document.getElementById('stars'),
        ctx = canvas.getContext('2d');
        let w = canvas.width = window.innerWidth,
        h = canvas.height = window.innerHeight;

        const stars = Array.from({length:200}, () => ({
        x: Math.random()*w, y: Math.random()*h,
        r: Math.random()*1.2+0.3,
        vx: (Math.random()-0.5)*0.15,
        vy: (Math.random()-0.5)*0.15,
        o: Math.random()*0.8+0.2
        }));

        function animateStars() {
        ctx.clearRect(0,0,w,h);
        stars.forEach(s => {
            s.x+=s.vx; s.y+=s.vy;
            if(s.x<0||s.x>w) s.vx*=-1;
            if(s.y<0||s.y>h) s.vy*=-1;
            ctx.beginPath();
            ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
            ctx.fillStyle = `rgba(95,174,135, ${s.o + Math.sin(Date.now()/1000 + s.x)*0.1})`;
            ctx.fill();
        });
        requestAnimationFrame(animateStars);
        }

        window.addEventListener('resize', () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
        });

        animateStars();
    