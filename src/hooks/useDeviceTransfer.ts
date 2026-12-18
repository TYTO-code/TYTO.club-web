import { useCallback, useEffect, useRef, useState } from 'react';
import { deviceTransferService, type Signal } from '../services/deviceTransferService';
import {
  CHUNK_SIZE,
  MAX_BUFFERED,
  deviceLabel,
  isOfferer,
  newClientId,
  normalizeKey,
  parseWire,
  safeFileName,
  type WireMessage,
} from '../utils/deviceTransfer';

export type TransferStatus = 'idle' | 'waiting' | 'approving' | 'connecting' | 'connected' | 'error' | 'refused';

export interface TransferItem {
  id: string;
  from: 'me' | 'peer';
  kind: 'msg' | 'file';
  text?: string;
  name?: string;
  size?: number;
  done?: number;
  url?: string;
}

const POLL_MS = 2000;
const CONNECT_TIMEOUT_MS = 20000;

/**
 * Conecta dois aparelhos pela mesma chave (WebRTC, sem STUN: só rede local). A API é só o ponto de
 * encontro do aperto de mão; mensagens e arquivos vão direto pelo canal de dados.
 */
export function useDeviceTransfer() {
  const [status, setStatus] = useState<TransferStatus>('idle');
  const [peerLabel, setPeerLabel] = useState('');
  const [myLabel, setMyLabel] = useState('');
  const [items, setItems] = useState<TransferItem[]>([]);
  const [invalidKey, setInvalidKey] = useState(false);

  const stateRef = useRef<{
    key: string;
    me: string;
    peer: string | null;
    since: number;
    timer: number | null;
    pc: RTCPeerConnection | null;
    channel: RTCDataChannel | null;
    pending: Signal | null;
    iceBuffer: RTCIceCandidateInit[];
    remoteSet: boolean;
    incoming: { id: string; name: string; size: number; mime: string; parts: ArrayBuffer[]; got: number } | null;
    deadline: number | null;
    urls: string[];
  } | null>(null);

  const addItem = (item: TransferItem) => setItems((prev) => [...prev, item]);
  const patchItem = (id: string, patch: Partial<TransferItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const teardown = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    if (s.timer) window.clearTimeout(s.timer);
    if (s.deadline) window.clearTimeout(s.deadline);
    s.channel?.close();
    s.pc?.close();
    s.urls.forEach((u) => URL.revokeObjectURL(u));
    stateRef.current = null;
  }, []);

  useEffect(() => teardown, [teardown]);

  const sendSignal = (kind: Signal['kind'], data: string) => {
    const s = stateRef.current;
    if (!s) return;
    void deviceTransferService.send(s.key, s.me, kind, data).catch(() => setStatus('error'));
  };

  const onChannelMessage = (event: MessageEvent) => {
    const s = stateRef.current;
    if (!s) return;
    if (typeof event.data === 'string') {
      const msg: WireMessage | null = parseWire(event.data);
      if (!msg) return;
      if (msg.t === 'msg') addItem({ id: crypto.randomUUID(), from: 'peer', kind: 'msg', text: msg.text });
      if (msg.t === 'file-start') {
        s.incoming = { id: msg.id, name: msg.name, size: msg.size, mime: msg.mime, parts: [], got: 0 };
        addItem({ id: msg.id, from: 'peer', kind: 'file', name: msg.name, size: msg.size, done: 0 });
      }
      if (msg.t === 'file-end' && s.incoming?.id === msg.id) {
        const f = s.incoming;
        const url = URL.createObjectURL(new Blob(f.parts, { type: f.mime || 'application/octet-stream' }));
        s.urls.push(url);
        patchItem(f.id, { done: f.size, url });
        s.incoming = null;
      }
    } else if (s.incoming) {
      const buf = event.data as ArrayBuffer;
      s.incoming.parts.push(buf);
      s.incoming.got += buf.byteLength;
      patchItem(s.incoming.id, { done: s.incoming.got });
    }
  };

  const setupChannel = (channel: RTCDataChannel) => {
    const s = stateRef.current;
    if (!s) return;
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = MAX_BUFFERED / 2;
    channel.onopen = () => {
      if (s.deadline) window.clearTimeout(s.deadline);
      setStatus('connected');
    };
    channel.onclose = () => setStatus((cur) => (cur === 'connected' ? 'waiting' : cur));
    channel.onmessage = onChannelMessage;
    s.channel = channel;
  };

  const createPeerConnection = () => {
    const s = stateRef.current!;
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.onicecandidate = (e) => {
      if (e.candidate) sendSignal('ice', JSON.stringify(e.candidate.toJSON()));
    };
    pc.ondatachannel = (e) => setupChannel(e.channel);
    s.pc = pc;
    s.remoteSet = false;
    s.iceBuffer = [];
    s.deadline = window.setTimeout(() => {
      if (stateRef.current?.channel?.readyState !== 'open') setStatus('error');
    }, CONNECT_TIMEOUT_MS);
    return pc;
  };

  const flushIce = async () => {
    const s = stateRef.current;
    if (!s?.pc) return;
    s.remoteSet = true;
    for (const c of s.iceBuffer.splice(0)) await s.pc.addIceCandidate(c).catch(() => undefined);
  };

  const startOffer = async () => {
    const s = stateRef.current;
    if (!s) return;
    const pc = createPeerConnection();
    setupChannel(pc.createDataChannel('transfer'));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    sendSignal('offer', JSON.stringify(offer));
    setStatus('connecting');
  };

  const handleSignals = async (signals: Signal[]) => {
    const s = stateRef.current;
    if (!s) return;
    for (const sig of signals) {
      s.since = Math.max(s.since, sig.seq);
    }
    const hellos = signals.filter((x) => x.kind === 'hello');
    const lastHello = hellos[hellos.length - 1];
    if (lastHello && lastHello.from !== s.peer && !s.channel) {
      s.peer = lastHello.from;
      setPeerLabel(deviceLabel(lastHello.from));
      s.pending = null;
      if (isOfferer(s.me, lastHello.from)) await startOffer();
      else setStatus('waiting');
    }
    for (const sig of signals) {
      if (sig.from !== s.peer) continue;
      if (sig.kind === 'offer' && !isOfferer(s.me, sig.from) && !s.pc) {
        s.pending = sig;
        setStatus('approving');
      } else if (sig.kind === 'answer' && isOfferer(s.me, sig.from) && s.pc && !s.remoteSet) {
        s.pending = sig;
        setStatus('approving');
      } else if (sig.kind === 'ice') {
        const init = JSON.parse(sig.data) as RTCIceCandidateInit;
        if (s.pc && s.remoteSet) await s.pc.addIceCandidate(init).catch(() => undefined);
        else s.iceBuffer.push(init);
      }
    }
  };

  const loop = async () => {
    const s = stateRef.current;
    if (!s) return;
    try {
      const signals = await deviceTransferService.poll(s.key, s.me, s.since);
      if (signals.length && stateRef.current === s) await handleSignals(signals);
    } catch {
      if (stateRef.current === s) setStatus('error');
    }
    if (stateRef.current === s) s.timer = window.setTimeout(loop, POLL_MS);
  };

  const connect = useCallback(
    (rawKey: string) => {
      const key = normalizeKey(rawKey);
      if (!key) {
        setInvalidKey(true);
        return;
      }
      setInvalidKey(false);
      teardown();
      const me = newClientId();
      stateRef.current = {
        key, me, peer: null, since: 0, timer: null, pc: null, channel: null, pending: null,
        iceBuffer: [], remoteSet: false, incoming: null, deadline: null, urls: [],
      };
      setMyLabel(deviceLabel(me));
      setPeerLabel('');
      setItems([]);
      setStatus('waiting');
      sendSignal('hello', '');
      void loop();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teardown],
  );

  const disconnect = useCallback(() => {
    teardown();
    setStatus('idle');
  }, [teardown]);

  const approve = useCallback(async (accept: boolean) => {
    const s = stateRef.current;
    const sig = s?.pending;
    if (!s || !sig) return;
    s.pending = null;
    if (!accept) {
      teardown();
      setStatus('refused');
      return;
    }
    setStatus('connecting');
    try {
      if (sig.kind === 'offer') {
        const pc = createPeerConnection();
        await pc.setRemoteDescription(JSON.parse(sig.data) as RTCSessionDescriptionInit);
        await flushIce();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        sendSignal('answer', JSON.stringify(answer));
      } else if (s.pc) {
        await s.pc.setRemoteDescription(JSON.parse(sig.data) as RTCSessionDescriptionInit);
        await flushIce();
      }
    } catch {
      setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teardown]);

  const sendMessage = useCallback((text: string) => {
    const s = stateRef.current;
    const trimmed = text.trim();
    if (!trimmed || s?.channel?.readyState !== 'open') return false;
    s.channel.send(JSON.stringify({ t: 'msg', text: trimmed } satisfies WireMessage));
    addItem({ id: crypto.randomUUID(), from: 'me', kind: 'msg', text: trimmed });
    return true;
  }, []);

  const sendFile = useCallback(async (file: File) => {
    const ch = stateRef.current?.channel;
    if (!ch || ch.readyState !== 'open') return;
    const id = crypto.randomUUID();
    const name = safeFileName(file.name);
    ch.send(JSON.stringify({ t: 'file-start', id, name, size: file.size, mime: file.type } satisfies WireMessage));
    addItem({ id, from: 'me', kind: 'file', name, size: file.size, done: 0 });
    for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
      if (ch.readyState !== 'open') return;
      while (ch.bufferedAmount > MAX_BUFFERED) {
        await new Promise<void>((resolve) => {
          ch.onbufferedamountlow = () => resolve();
        });
      }
      ch.send(await file.slice(offset, offset + CHUNK_SIZE).arrayBuffer());
      patchItem(id, { done: Math.min(offset + CHUNK_SIZE, file.size) });
    }
    ch.send(JSON.stringify({ t: 'file-end', id } satisfies WireMessage));
    patchItem(id, { done: file.size });
  }, []);

  return { status, items, myLabel, peerLabel, invalidKey, connect, disconnect, approve, sendMessage, sendFile };
}
