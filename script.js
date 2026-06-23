// Song library with pre-defined durations
const songs = [
  { title: "Midnight Dreams", artist: "Luna Echo", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", duration: 210, audio: null, loaded: false },
  { title: "Electric Heart", artist: "Neon Pulse", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", duration: 195, audio: null, loaded: false },
  { title: "Golden Horizon", artist: "Aurora Waves", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", duration: 228, audio: null, loaded: false },
  { title: "Velvet Night", artist: "Midnight Groove", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", duration: 183, audio: null, loaded: false },
  { title: "Starlight", artist: "Cosmic Echo", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", duration: 204, audio: null, loaded: false }
];

// DOM Elements
let currentAudio = null;
const playBtn = document.getElementById('play');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');
const currentSpan = document.getElementById('current');
const durationSpan = document.getElementById('duration');
const volumeSlider = document.getElementById('volume');
const titleEl = document.getElementById('title');
const artistEl = document.getElementById('artist');
const playlistEl = document.getElementById('playlist');
const trackCountSpan = document.getElementById('trackCount');
const disc = document.getElementById('disc');

// State variables
let currentIndex = 0;
let isPlaying = false;
let isDragging = false;
let loadingNext = false;

// Format time helper
function formatTime(seconds) {
  if (isNaN(seconds) || seconds === undefined || seconds === Infinity) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Pre-load next song for smooth transition
function preloadNextSong() {
  const nextIndex = (currentIndex + 1) % songs.length;
  const nextSong = songs[nextIndex];
  
  if (!nextSong.audio) {
    nextSong.audio = new Audio();
    nextSong.audio.preload = 'auto';
    nextSong.audio.src = nextSong.src;
    nextSong.audio.load();
    nextSong.loaded = true;
    console.log(`Pre-loaded: ${nextSong.title}`);
  }
}

// Create and setup audio for current song
function setupAudio(song) {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  
  if (!song.audio) {
    song.audio = new Audio();
    song.audio.src = song.src;
    song.audio.preload = 'auto';
    song.audio.load();
    song.loaded = true;
  }
  
  currentAudio = song.audio;
  
  // Remove old event listeners
  currentAudio.removeEventListener('timeupdate', updateProgress);
  currentAudio.removeEventListener('ended', onSongEnd);
  currentAudio.removeEventListener('canplaythrough', onSongReady);
  
  // Add new event listeners
  currentAudio.addEventListener('timeupdate', updateProgress);
  currentAudio.addEventListener('ended', onSongEnd);
  currentAudio.addEventListener('canplaythrough', onSongReady);
  currentAudio.addEventListener('loadedmetadata', onMetadataLoaded);
}

// When song is ready to play
function onSongReady() {
  if (loadingNext) {
    loadingNext = false;
    if (isPlaying && currentAudio) {
      currentAudio.play().then(() => {
        disc.classList.add('playing');
      }).catch(e => console.log('Play error:', e));
    }
  }
}

// When metadata is loaded
function onMetadataLoaded() {
  if (currentAudio && currentAudio.duration && isFinite(currentAudio.duration)) {
    durationSpan.textContent = formatTime(currentAudio.duration);
    if (songs[currentIndex] && !songs[currentIndex].duration) {
      songs[currentIndex].duration = currentAudio.duration;
      updatePlaylistDuration(currentIndex, formatTime(currentAudio.duration));
    }
  }
}

// Update single track duration in playlist
function updatePlaylistDuration(index, durationText) {
  const tracks = document.querySelectorAll('.track');
  if (tracks[index]) {
    const durationSpan = tracks[index].querySelector('.track-duration');
    if (durationSpan) {
      durationSpan.textContent = durationText;
    }
  }
}

// Load song
function loadSong(index, autoPlay = false) {
  const song = songs[index];
  if (!song) return;
  
  // Pre-load next song for smooth transition
  preloadNextSong();
  
  // Setup audio for current song
  setupAudio(song);
  
  // Update UI
  titleEl.textContent = song.title;
  artistEl.textContent = song.artist;
  
  // Set duration from pre-defined or metadata
  if (song.duration) {
    durationSpan.textContent = formatTime(song.duration);
  } else {
    durationSpan.textContent = '--:--';
  }
  
  // Reset progress
  progressFill.style.width = '0%';
  currentSpan.textContent = '0:00';
  
  // Highlight active track
  highlightTrack(index);
  
  // Auto-play if requested
  if (autoPlay || isPlaying) {
    loadingNext = true;
    currentAudio.play().then(() => {
      isPlaying = true;
      updatePlayIcon(true);
      disc.classList.add('playing');
      loadingNext = false;
    }).catch(e => {
      console.log('Play error:', e);
      loadingNext = false;
      isPlaying = false;
      updatePlayIcon(false);
    });
  }
}

// Handle song end
function onSongEnd() {
  // Move to next song
  currentIndex = (currentIndex + 1) % songs.length;
  
  // Load and play next song immediately
  const nextSong = songs[currentIndex];
  
  // If next song is pre-loaded, use it
  if (nextSong.audio && nextSong.loaded) {
    if (currentAudio) {
      currentAudio.pause();
    }
    currentAudio = nextSong.audio;
    
    // Update event listeners
    currentAudio.removeEventListener('timeupdate', updateProgress);
    currentAudio.removeEventListener('ended', onSongEnd);
    currentAudio.addEventListener('timeupdate', updateProgress);
    currentAudio.addEventListener('ended', onSongEnd);
    
    // Update UI
    titleEl.textContent = nextSong.title;
    artistEl.textContent = nextSong.artist;
    durationSpan.textContent = formatTime(nextSong.duration);
    progressFill.style.width = '0%';
    currentSpan.textContent = '0:00';
    highlightTrack(currentIndex);
    
    // Play immediately
    currentAudio.currentTime = 0;
    currentAudio.play().then(() => {
      isPlaying = true;
      updatePlayIcon(true);
      disc.classList.add('playing');
    }).catch(e => console.log('Auto-play error:', e));
  } else {
    // Fallback: load normally
    loadSong(currentIndex, true);
  }
  
  // Pre-load next song for future
  preloadNextSong();
}

// Highlight active track in playlist
function highlightTrack(index) {
  const tracks = document.querySelectorAll('.track');
  tracks.forEach((track, i) => {
    if (i === index) {
      track.classList.add('active');
    } else {
      track.classList.remove('active');
    }
  });
}

// Update play/pause icon
function updatePlayIcon(playing) {
  const icon = document.getElementById('playIcon');
  if (playing) {
    icon.innerHTML = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
  } else {
    icon.innerHTML = '<path d="M8 5v14l11-7z"/>';
  }
}

// Toggle play/pause
function togglePlay() {
  if (!currentAudio) return;
  
  if (isPlaying) {
    currentAudio.pause();
    isPlaying = false;
    updatePlayIcon(false);
    disc.classList.remove('playing');
  } else {
    currentAudio.play().then(() => {
      isPlaying = true;
      updatePlayIcon(true);
      disc.classList.add('playing');
    }).catch(err => {
      console.warn('Playback error:', err);
      // If play fails, try reloading
      currentAudio.load();
      setTimeout(() => {
        currentAudio.play().then(() => {
          isPlaying = true;
          updatePlayIcon(true);
          disc.classList.add('playing');
        }).catch(e => console.log(e));
      }, 100);
    });
  }
}

// Next song
function nextSong() {
  if (currentAudio) {
    currentAudio.pause();
  }
  currentIndex = (currentIndex + 1) % songs.length;
  loadSong(currentIndex, true);
}

// Previous song
function prevSong() {
  if (currentAudio) {
    currentAudio.pause();
  }
  currentIndex = (currentIndex - 1 + songs.length) % songs.length;
  loadSong(currentIndex, true);
}

// Update progress
function updateProgress() {
  if (!isDragging && currentAudio && currentAudio.duration && isFinite(currentAudio.duration)) {
    const percent = (currentAudio.currentTime / currentAudio.duration) * 100;
    progressFill.style.width = `${percent}%`;
    currentSpan.textContent = formatTime(currentAudio.currentTime);
  }
}

// Seek functionality
function seek(e) {
  const rect = progressBar.getBoundingClientRect();
  let x = e.clientX - rect.left;
  let percent = Math.min(Math.max(x / rect.width, 0), 1);
  
  if (currentAudio && currentAudio.duration && isFinite(currentAudio.duration)) {
    currentAudio.currentTime = percent * currentAudio.duration;
    progressFill.style.width = `${percent * 100}%`;
    currentSpan.textContent = formatTime(currentAudio.currentTime);
  }
}

// Set volume
function setVolume() {
  if (currentAudio) {
    currentAudio.volume = volumeSlider.value;
  }
  // Also set volume for all pre-loaded songs
  songs.forEach(song => {
    if (song.audio) {
      song.audio.volume = volumeSlider.value;
    }
  });
}

// Render playlist
function renderPlaylist() {
  playlistEl.innerHTML = '';
  songs.forEach((song, idx) => {
    const track = document.createElement('div');
    track.className = 'track';
    if (idx === currentIndex) track.classList.add('active');
    
    track.innerHTML = `
      <div class="track-info">
        <div class="track-title">${escapeHtml(song.title)}</div>
        <div class="track-artist">${escapeHtml(song.artist)}</div>
      </div>
      <div class="track-duration">${formatTime(song.duration)}</div>
    `;
    
    track.addEventListener('click', () => {
      if (currentIndex === idx && isPlaying) return;
      
      if (currentAudio) {
        currentAudio.pause();
      }
      currentIndex = idx;
      loadSong(currentIndex, true);
    });
    
    playlistEl.appendChild(track);
  });
  trackCountSpan.textContent = `${songs.length} tracks`;
}

// Pre-load all songs initially for faster switching
function preloadAllSongs() {
  songs.forEach((song, index) => {
    setTimeout(() => {
      if (!song.audio) {
        song.audio = new Audio();
        song.audio.preload = 'auto';
        song.audio.src = song.src;
        song.audio.load();
        song.audio.volume = volumeSlider.value;
        song.loaded = true;
        console.log(`Pre-loaded song ${index + 1}: ${song.title}`);
      }
    }, index * 500); // Stagger loading to avoid network congestion
  });
}

// Escape HTML to prevent XSS
function escapeHtml(str) {
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

// Setup event listeners
function setupEvents() {
  // Progress bar drag events
  progressBar.addEventListener('mousedown', (e) => {
    isDragging = true;
    seek(e);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    e.preventDefault();
  });
  
  function onMouseMove(e) {
    if (isDragging) seek(e);
  }
  
  function onMouseUp() {
    isDragging = false;
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
  }
}

// Initialize the player
function init() {
  renderPlaylist();
  setupEvents();
  
  volumeSlider.addEventListener('input', setVolume);
  
  playBtn.addEventListener('click', togglePlay);
  prevBtn.addEventListener('click', prevSong);
  nextBtn.addEventListener('click', nextSong);
  
  // Pre-load all songs for smooth playback
  preloadAllSongs();
  
  // Load first song
  loadSong(0, false);
  
  // Auto-play attempt after pre-loading
  setTimeout(() => {
    if (currentAudio) {
      currentAudio.play().then(() => {
        isPlaying = true;
        updatePlayIcon(true);
        disc.classList.add('playing');
      }).catch(() => {
        console.log('Click play to start music');
      });
    }
  }, 1500);
}

// Start the app
init();