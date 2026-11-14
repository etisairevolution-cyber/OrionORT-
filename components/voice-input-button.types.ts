export type VoiceInputButtonProps = {
  disabled: boolean;
  onTranscript: (text: string) => void;
  onBusyChange: (busy: boolean) => void;
  onStatusChange: (message: string | null, isError?: boolean) => void;
};
