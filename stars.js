function createStars() {
  const stars = document.getElementById('stars');
  const numberOfStars = 150; // Increased number of stars

  // Clear existing stars
  stars.innerHTML = '';

  function createStar(type = 'normal') {
    const star = document.createElement('div');
    star.className = `star ${type}`;
    
    // Size calculation based on type
    let size;
    switch(type) {
      case 'slow':
        size = Math.random() * 2 + 3; // 3-5px
        break;
      case 'medium':
        size = Math.random() * 1.5 + 2; // 2-3.5px
        break;
      default:
        size = Math.random() * 1 + 1.5; // 1.5-2.5px
    }
    
    star.style.width = size + 'px';
    star.style.height = size + 'px';
    
    // Random position across the entire viewport
    star.style.left = Math.random() * 98 + 1 + '%'; // 1-99%
    star.style.top = Math.random() * 98 + 1 + '%';  // 1-99%
    
    // Random z-index for parallax effect
    const zIndex = Math.floor(Math.random() * 3);
    star.style.zIndex = -1 - zIndex;
    
    // Color and glow based on type
    let color, minOpacity, maxOpacity, glowDuration;
    switch(type) {
      case 'slow':
        color = ['#7b68ee', '#00ffff', '#ff1493', '#ffd700'][Math.floor(Math.random() * 4)];
        minOpacity = 0.7;
        maxOpacity = 1;
        glowDuration = Math.random() * 3 + 4 + 's'; // 4-7s
        break;
      case 'medium':
        color = ['#ffffff', '#7b68ee', '#00ffff'][Math.floor(Math.random() * 3)];
        minOpacity = 0.5;
        maxOpacity = 0.9;
        glowDuration = Math.random() * 2 + 3 + 's'; // 3-5s
        break;
      default:
        color = '#ffffff';
        minOpacity = 0.3;
        maxOpacity = 0.7;
        glowDuration = Math.random() * 2 + 2 + 's'; // 2-4s
    }
    
    star.style.background = color;
    star.style.boxShadow = `0 0 ${size * 2}px ${color}`;
    
    // Set custom properties for animation
    star.style.setProperty('--min-opacity', minOpacity);
    star.style.setProperty('--max-opacity', maxOpacity);
    star.style.setProperty('--glow-duration', glowDuration);
    
    // Random animation delay
    const delay = Math.random() * -5;
    star.style.animationDelay = delay + 's';
    
    return star;
  }

  // Utility function to map range
  function mapRange(value, inMin, inMax, outMin, outMax) {
    return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
  }

  // Distribution of star types
  const starCounts = {
    normal: Math.floor(numberOfStars * 0.6),  // 60% normal stars
    medium: Math.floor(numberOfStars * 0.3),  // 30% medium stars
    slow: Math.floor(numberOfStars * 0.1)     // 10% slow/large stars
  };

  // Create stars in layers for better depth effect
  const layers = [0, 1, 2]; // Three depth layers
  layers.forEach(layer => {
    // Create normal stars
    for (let i = 0; i < Math.floor(starCounts.normal / 3); i++) {
      const star = createStar('normal');
      star.style.transform = `translateZ(${layer * -50}px)`;
      stars.appendChild(star);
    }
    
    // Create medium stars
    for (let i = 0; i < Math.floor(starCounts.medium / 3); i++) {
      const star = createStar('medium');
      star.style.transform = `translateZ(${layer * -50}px)`;
      stars.appendChild(star);
    }
  });

  // Create slow/large stars (always in front for better visibility)
  for (let i = 0; i < starCounts.slow; i++) {
    const star = createStar('slow');
    star.style.transform = 'translateZ(0)';
    stars.appendChild(star);
  }

  // Optional: Periodically adjust star brightness for more dynamic effect
  setInterval(() => {
    const allStars = stars.getElementsByClassName('star');
    for (const star of allStars) {
      if (Math.random() < 0.1) { // 10% chance to adjust each star
        const currentDuration = parseFloat(getComputedStyle(star).getPropertyValue('--glow-duration'));
        const newDuration = (Math.random() * 2 + 2) + 's';
        star.style.setProperty('--glow-duration', newDuration);
      }
    }
  }, 5000); // Check every 5 seconds
}

// Initial creation
createStars();

// Monitor visibility and pause animations when tab is not visible
document.addEventListener('visibilitychange', () => {
  const stars = document.getElementById('stars');
  const playState = document.hidden ? 'paused' : 'running';
  
  for (const star of stars.children) {
    star.style.animationPlayState = playState;
  }
});

// Initial creation
createStars();

// Recreate stars periodically to keep the animation fresh
setInterval(createStars, 25000);
