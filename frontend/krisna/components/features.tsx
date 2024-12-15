import { Check } from 'lucide-react'

export function Features() {
  return (
    <section className="py-24">
      <div className="w-full">
        <h2 className="text-4xl font-bold text-center mb-16">all the good stuff</h2>
        
        <div className="bg-gray-50 p-8 rounded-3xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-2xl">
              <h3 className="text-2xl font-bold mb-4">therapy on demand</h3>
              <p className="text-lg text-muted-foreground mb-8">
                got stuff on your mind? just start yapping with kris.na, your real-time ai therapist that's ready 24/7.
              </p>
              <ul className="space-y-4">
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-yellow-400" />
                  <span>real-time, voice-based conversation</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-yellow-400" />
                  <span>accessible anytime, anywhere</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-yellow-400" />
                  <span>never need a friend at 3 a.m. again</span>
                </li>
              </ul>
            </div>
            
            <div className="bg-white p-8 rounded-2xl">
              <h3 className="text-2xl font-bold mb-4">safe & sound</h3>
              <p className="text-lg text-muted-foreground mb-8">
                spill all the tea — kris.na's got you. your sessions are secure and confidential.
              </p>
              <ul className="space-y-4">
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-yellow-400" />
                  <span>end-to-end encryption</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-yellow-400" />
                  <span>no data sharing or recording</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-yellow-400" />
                  <span>private and judgment-free zone</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

