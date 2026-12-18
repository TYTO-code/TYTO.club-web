/** Textos da ferramenta "Enviar ao celular" (Developer Tools), em pt, en e es. */

export interface DeviceTransferText {
  name: string;
  description: string;
  keyLabel: string;
  keyPlaceholder: string;
  keyHint: string;
  connect: string;
  disconnect: string;
  waiting: string;
  connecting: string;
  connected: string;
  invalidKey: string;
  failed: string;
  approve: (device: string) => string;
  accept: string;
  refuse: string;
  refused: string;
  sameNetwork: string;
  messagePlaceholder: string;
  send: string;
  sendFile: string;
  you: string;
  other: string;
  download: string;
  receiving: string;
  empty: string;
  copy: string;
}

export const DEVICE_TRANSFER_TEXT: Record<'pt' | 'en' | 'es', DeviceTransferText> = {
  pt: {
    name: 'Enviar ao celular',
    description: 'Passe mensagens e arquivos entre computador e celular na mesma rede, sem WhatsApp.',
    keyLabel: 'Chave de conexão',
    keyPlaceholder: 'Digite a mesma chave nos dois aparelhos',
    keyHint: 'De 8 a 64 letras e números. Use uma chave difícil de adivinhar. O conteúdo vai direto entre os aparelhos, não passa pelo servidor.',
    connect: 'Conectar',
    disconnect: 'Desconectar',
    waiting: 'Aguardando o outro aparelho entrar com a mesma chave…',
    connecting: 'Conectando…',
    connected: 'Conectado',
    invalidKey: 'Chave inválida: use de 8 a 64 letras e números.',
    failed: 'Não foi possível conectar. Confira se os dois aparelhos estão na mesma rede e usam a mesma chave.',
    approve: (d) => `O aparelho ${d} quer se conectar. Confira se este é o código do outro aparelho (aparece em "Conectado" lá).`,
    accept: 'Aceitar',
    refuse: 'Recusar',
    refused: 'Conexão recusada.',
    sameNetwork: 'Os dois aparelhos precisam estar na mesma rede e com esta página aberta.',
    messagePlaceholder: 'Escreva uma mensagem',
    send: 'Enviar',
    sendFile: 'Enviar arquivo',
    you: 'Você',
    other: 'Outro aparelho',
    download: 'Baixar',
    receiving: 'Recebendo',
    empty: 'Nada enviado ainda.',
    copy: 'Copiar',
  },
  en: {
    name: 'Send to phone',
    description: 'Pass messages and files between computer and phone on the same network, no WhatsApp needed.',
    keyLabel: 'Connection key',
    keyPlaceholder: 'Type the same key on both devices',
    keyHint: '8 to 64 letters and numbers. Pick a key that is hard to guess. Content goes straight between the devices, not through the server.',
    connect: 'Connect',
    disconnect: 'Disconnect',
    waiting: 'Waiting for the other device to join with the same key…',
    connecting: 'Connecting…',
    connected: 'Connected',
    invalidKey: 'Invalid key: use 8 to 64 letters and numbers.',
    failed: 'Could not connect. Check that both devices are on the same network and use the same key.',
    approve: (d) => `Device ${d} wants to connect. Check this is the other device's code (it shows under "Connected" there).`,
    accept: 'Accept',
    refuse: 'Refuse',
    refused: 'Connection refused.',
    sameNetwork: 'Both devices must be on the same network with this page open.',
    messagePlaceholder: 'Write a message',
    send: 'Send',
    sendFile: 'Send file',
    you: 'You',
    other: 'Other device',
    download: 'Download',
    receiving: 'Receiving',
    empty: 'Nothing sent yet.',
    copy: 'Copy',
  },
  es: {
    name: 'Enviar al celular',
    description: 'Pasa mensajes y archivos entre computadora y celular en la misma red, sin WhatsApp.',
    keyLabel: 'Clave de conexión',
    keyPlaceholder: 'Escribe la misma clave en los dos dispositivos',
    keyHint: 'De 8 a 64 letras y números. Usa una clave difícil de adivinar. El contenido va directo entre los dispositivos, no pasa por el servidor.',
    connect: 'Conectar',
    disconnect: 'Desconectar',
    waiting: 'Esperando que el otro dispositivo entre con la misma clave…',
    connecting: 'Conectando…',
    connected: 'Conectado',
    invalidKey: 'Clave inválida: usa de 8 a 64 letras y números.',
    failed: 'No se pudo conectar. Verifica que ambos dispositivos estén en la misma red y usen la misma clave.',
    approve: (d) => `El dispositivo ${d} quiere conectarse. Verifica que este sea el código del otro dispositivo (aparece en "Conectado" allá).`,
    accept: 'Aceptar',
    refuse: 'Rechazar',
    refused: 'Conexión rechazada.',
    sameNetwork: 'Los dos dispositivos deben estar en la misma red con esta página abierta.',
    messagePlaceholder: 'Escribe un mensaje',
    send: 'Enviar',
    sendFile: 'Enviar archivo',
    you: 'Tú',
    other: 'Otro dispositivo',
    download: 'Descargar',
    receiving: 'Recibiendo',
    empty: 'Nada enviado todavía.',
    copy: 'Copiar',
  },
};
