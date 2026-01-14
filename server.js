import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import fetch from 'node-fetch';
import cron from 'node-cron';

const app = express();
const port = process.env.PORT || 3000;

let characterCache = [];
let lastUpdate = null;


function mapCharacterData(genshinDevData, name) {
  return {
    character_name: genshinDevData.name || name,
    rarity: genshinDevData.rarity || 5,
    region: genshinDevData.nation || 'Unknown',
    vision: genshinDevData.vision || 'None',
    weapon_type: genshinDevData.weapon || 'Unknown',
    affiliation: genshinDevData.affiliation || '',
    birthday: genshinDevData.birthday || '',
    constellation: genshinDevData.constellation || '',
    icon_url: `https://genshin.dev/characters/${name}/icon`,
    icon_big: `https://genshin.dev/characters/${name}/icon-big`,
    portrait: `https://genshin.dev/characters/${name}/portrait`,
    gacha_card: `https://genshin.dev/characters/${name}/gacha-card`,
    gacha_splash: `https://genshin.dev/characters/${name}/gacha-splash`,
  
    hp_90_90: 0,
    atk_90_90: 0,
    def_90_90: 0,
    limited: false,
    abyss_usage_rate: 0,
  };
}


async function fetchCharactersFromAPI() {
  try {
    console.log('Fetching character list from Genshin.dev...');
    
   
    const listRes = await fetch('https://genshin.dev/characters');
    if (!listRes.ok) throw new Error(`Failed to fetch character list: ${listRes.status}`);
    
    const names = await listRes.json();
    console.log(`Found ${names.length} characters`);
    
  
    const characters = await Promise.all(
      names.map(async (name) => {
        try {
          const res = await fetch(`https://genshin.dev/characters/${name}`);
          if (!res.ok) {
            console.warn(`Failed to fetch ${name}: ${res.status}`);
            return null;
          }
          const data = await res.json();
          return mapCharacterData(data, name);
        } catch (err) {
          console.error(`Error fetching ${name}:`, err.message);
          return null;
        }
      })
    );
    
    // Filter out failed fetches
    const validCharacters = characters.filter(c => c !== null);
    console.log(`Successfully fetched ${validCharacters.length} characters`);
    
    return validCharacters;
    
  } catch (error) {
    console.error('Error fetching from Genshin.dev API:', error);
    throw error;
  }
}

// Optional: Merge with local CSV data (stats, abyss usage)
async function mergeWithLocalData(apiCharacters) {
  try {
    const csvPath = path.join(process.cwd(), 'CSV', 'genshin.csv');
    const csvContent = await fs.readFile(csvPath, 'utf8');
    
    // Simple CSV parsing
    const lines = csvContent.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    const csvMap = new Map();
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      const name = values[0]?.trim();
      if (!name) continue;
      
      const row = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx]?.trim() || '';
      });
      csvMap.set(name, row);
    }
    
    // Merge: API data + CSV stats
    return apiCharacters.map(char => {
      const csvData = csvMap.get(char.character_name);
      if (csvData) {
        return {
          ...char,
          hp_90_90: parseInt(csvData.hp_90_90) || char.hp_90_90,
          atk_90_90: parseInt(csvData.atk_90_90) || char.atk_90_90,
          def_90_90: parseInt(csvData.def_90_90) || char.def_90_90,
          limited: csvData.limited === 'TRUE',
          abyss_usage_rate: parseFloat(csvData.abyss_usage_rate) || 0,
        };
      }
      return char;
    });
    
  } catch (error) {
    console.log('No local CSV or merge failed, using API data only:', error.message);
    return apiCharacters;
  }
}

// Update character data
async function updateCharacterData() {
  try {
    console.log('Updating character data...');
    const apiChars = await fetchCharactersFromAPI();
    characterCache = await mergeWithLocalData(apiChars);
    lastUpdate = new Date().toISOString();
    console.log(`Character data updated at ${lastUpdate}`);
  } catch (error) {
    console.error('Failed to update character data:', error);
    if (characterCache.length === 0) {
      throw new Error('No character data available');
    }
  }
}

// API endpoint: Get all characters
app.get('/api/characters', async (req, res) => {
  try {
    if (characterCache.length === 0) {
      await updateCharacterData();
    }
    res.json({
      data: characterCache,
      lastUpdate,
      count: characterCache.length
    });
  } catch (error) {
    console.error('Error in /api/characters:', error);
    res.status(500).json({ error: 'Failed to fetch character data' });
  }
});

// API endpoint: Get single character
app.get('/api/characters/:name', (req, res) => {
  const name = req.params.name.toLowerCase();
  const character = characterCache.find(c => 
    c.character_name.toLowerCase().replace(/\s+/g, '-') === name ||
    c.character_name.toLowerCase() === name
  );
  
  if (character) {
    res.json(character);
  } else {
    res.status(404).json({ error: 'Character not found' });
  }
});

// API endpoint: Force refresh
app.post('/api/refresh', async (req, res) => {
  try {
    await updateCharacterData();
    res.json({ success: true, lastUpdate, count: characterCache.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve static files (front-end)
app.use(express.static(path.join(process.cwd(), 'FrontEndStuff')));
app.use('/css', express.static(path.join(process.cwd(), 'CSS')));
app.use('/backend', express.static(path.join(process.cwd(), 'BackEndStuff')));

// Schedule automatic updates every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log('Running scheduled character data update...');
  await updateCharacterData().catch(err => 
    console.error('Scheduled update failed:', err)
  );
});

// Initial data load and start server
console.log('Starting Genshin Impact API server...');
updateCharacterData()
  .catch(err => console.error('Initial data load failed:', err))
  .finally(() => {
    app.listen(port, () => {
      console.log(`✓ Server running at http://localhost:${port}`);
      console.log(`✓ API endpoint: http://localhost:${port}/api/characters`);
      console.log(`✓ Auto-refresh: Every 6 hours`);
    });
  });
