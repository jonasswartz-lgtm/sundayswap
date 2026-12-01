const STEPS: [string, string][] = [
  ['Cook one big meal', 'Make enough for every family in your group. Each portion for one family is called a share.'],
  ['Post it', "Add the dish, what it's free from, and a Sunday pickup time."],
  ['Claim shares', "Pick the neighbors' meals you want. Each card warns you if someone at home can't eat it."],
  ['Pick up on Sunday', "Collect your meals at each cook's door. Bring back last week's containers."],
]

/** The weekly loop, in order. */
export function HowItWorks() {
  return (
    <ol className="how">
      {STEPS.map(([title, body]) => (
        <li key={title}>
          <b>{title}</b>
          <span>{body}</span>
        </li>
      ))}
    </ol>
  )
}
