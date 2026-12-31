function Placeholder({ title }: { title: string }) {
  return <div className="page"><h1>{title}</h1><p className="muted">Folgt in einer späteren Version.</p></div>
}
export const TrainingPage = () => <Placeholder title="Training" />
