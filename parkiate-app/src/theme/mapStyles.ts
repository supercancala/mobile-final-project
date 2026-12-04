/** Google Maps night style tuned to the Noche Managua plum palette. */
export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#14102a' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a5a1b8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#090714' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1c1636' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#162a2a' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a2250' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#4c3a8a' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#1c1636' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0b1030' }] },
];
