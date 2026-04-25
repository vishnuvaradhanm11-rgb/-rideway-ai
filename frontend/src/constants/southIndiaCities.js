const SOUTH_INDIA_CITIES = {
  // Tamil Nadu — major cities
  "Chennai": [13.0827, 80.2707],
  "Coimbatore": [11.0168, 76.9558],
  "Madurai": [9.9252, 78.1198],
  "Trichy": [10.7905, 78.7047],
  "Tiruchirappalli": [10.7905, 78.7047],
  "Salem": [11.6643, 78.1460],
  "Tirunelveli": [8.7139, 77.7567],
  "Vellore": [12.9165, 79.1325],
  "Erode": [11.3410, 77.7172],
  "Tiruppur": [11.1085, 77.3411],
  "Thanjavur": [10.7870, 79.1378],
  "Dindigul": [10.3624, 77.9695],
  "Cuddalore": [11.7447, 79.7689],
  "Kancheepuram": [12.8185, 79.6947],
  "Kumbakonam": [10.9602, 79.3845],
  "Namakkal": [11.2189, 78.1674],
  "Komarapalayam": [11.4394, 77.6986],
  "Hosur": [12.7409, 77.8253],
  "Ooty": [11.4102, 76.6950],
  "Kodaikanal": [10.2381, 77.4892],
  "Karur": [10.9601, 78.0766],
  "Pudukkottai": [10.3833, 78.8001],
  "Sivakasi": [9.4536, 77.7987],
  "Virudhunagar": [9.5769, 77.9620],
  "Ramanathapuram": [9.3639, 78.8395],
  "Thoothukudi": [8.7642, 78.1348],
  "Nagercoil": [8.1833, 77.4119],
  "Kanyakumari": [8.0883, 77.5385],
  "Villupuram": [11.9396, 79.4909],
  "Tindivanam": [12.2358, 79.6567],
  "Vandavasi": [12.5000, 79.6333],
  "Ambattur": [13.0983, 80.1647],
  "Perambur": [13.1185, 80.2347],
  "Avadi": [13.1067, 80.1017],
  "Tambaram": [12.9249, 80.1000],
  "Velachery": [12.9782, 80.2209],
  "Trichy East": [10.8050, 78.7200],
  "Mettupalayam": [11.2971, 76.9366],
  "Pollachi": [10.6591, 77.0075],
  "Udumalpet": [10.5858, 77.2486],
  "Gudalur": [11.4988, 76.4924],
  "Bhavani": [11.4478, 77.6832],
  "Anthiyur": [11.5833, 77.6000],
  "Gobichettipalayam": [11.4533, 77.4461],
  "Rasipuram": [11.4667, 78.1833],
  "Tiruchengode": [11.3903, 77.8950],
  "Sankagiri": [11.9750, 77.8500],
  "Dharapuram": [10.7333, 77.5167],
  "Palani": [10.4478, 77.5215],
  "Batlagundu": [10.1633, 77.7517],
  // South India — other states (15 cities)
  "Bengaluru": [12.9716, 77.5946],
  "Bangalore": [12.9716, 77.5946],
  "Mysuru": [12.2958, 76.6394],
  "Mangaluru": [12.8698, 74.8426],
  "Hubballi": [15.3647, 75.1240],
  "Hyderabad": [17.3850, 78.4867],
  "Vijayawada": [16.5062, 80.6480],
  "Visakhapatnam": [17.6868, 83.2185],
  "Tirupati": [13.6288, 79.4192],
  "Kochi": [9.9312, 76.2673],
  "Thiruvananthapuram": [8.5241, 76.9366],
  "Kozhikode": [11.2588, 75.7804],
  "Thrissur": [10.5276, 76.2144],
  "Puducherry": [11.9416, 79.8083],
  "Madanapalle": [13.5500, 78.5000]
}

const SOUTH_INDIA_CITY_KEYS = Object.keys(SOUTH_INDIA_CITIES)
  .slice()
  .sort((a, b) => a.localeCompare(b))

const SOUTH_INDIA_CITY_LOOKUP = SOUTH_INDIA_CITY_KEYS.reduce((acc, name) => {
  acc[name.toLowerCase()] = SOUTH_INDIA_CITIES[name]
  return acc
}, {})

const normalizeCityKey = (value) => (value || '').trim().toLowerCase()

const getCityCoords = (value) => SOUTH_INDIA_CITY_LOOKUP[normalizeCityKey(value)] || null

export {
  SOUTH_INDIA_CITIES,
  SOUTH_INDIA_CITY_KEYS,
  normalizeCityKey,
  getCityCoords
}
