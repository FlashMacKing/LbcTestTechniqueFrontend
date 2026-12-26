import { useEffect, useId, useRef } from 'react'

interface SearchFieldProps {
  label: string
  onSearch: (query: string) => void
}

export function SearchField({ label, onSearch }: SearchFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  // What was typed before React was ready, or put back by the browser
  useEffect(() => {
    if (inputRef.current?.value) {
      onSearch(inputRef.current.value)
    }
  }, [onSearch])

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        autoComplete="off"
        onChange={(event) => onSearch(event.target.value)}
        className="min-h-12 w-full rounded-3xl border-2 border-control bg-white px-4.5 py-2"
      />
    </div>
  )
}
