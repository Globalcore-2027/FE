export default function KidLoading({ failed }: { failed: boolean }) {
  return (
    <main className="kid-screen is-center">
      <p role="status">{failed ? "인터넷이 잠깐 끊겼어. 조금만 기다려 줘." : "지도를 펼치고 있어"}</p>
    </main>
  );
}
