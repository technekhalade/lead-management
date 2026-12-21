import { WorkspaceView } from './workspace-view'
import { readWorkspace } from './workspace-data'

export const metadata = {
  title: 'Leadbook — Lead & project manager',
  description: 'A private workspace for managing customer leads and projects.',
  robots: { index: false, follow: false },
}

export default async function HomePage() {
  return <WorkspaceView workspace={await readWorkspace()} />
}
