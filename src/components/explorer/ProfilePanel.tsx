import { Building2, CalendarDays, ExternalLink, Link2, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { formatCompactNumber, formatMonthYear, formatNumber, isValidDate } from '@/lib/format'
import type { Profile } from '@/lib/github/types'

interface ProfilePanelProps {
  profile: Profile
  headingRef?: React.Ref<HTMLHeadingElement>
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <dt className="mt-0.5 shrink-0 text-muted-foreground">
        {icon}
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  )
}

/** Identity and headline numbers. Everything rendered from the API goes through JSX text, never HTML. */
export function ProfilePanel({ profile, headingRef }: ProfilePanelProps) {
  const displayName = profile.name ?? profile.login
  const counts = [
    { value: profile.publicRepos, label: profile.publicRepos === 1 ? 'repository' : 'repositories' },
    { value: profile.followers, label: profile.followers === 1 ? 'follower' : 'followers' },
    { value: profile.following, label: 'following' },
  ]

  return (
    <section aria-labelledby="profile-heading" className="flex flex-col gap-6">
      <div className="flex items-center gap-4 lg:flex-col lg:items-start">
        <img
          src={profile.avatarUrl}
          alt=""
          width={112}
          height={112}
          referrerPolicy="no-referrer"
          className="size-20 shrink-0 rounded-2xl border bg-muted object-cover sm:size-24 lg:size-28"
        />
        <div className="min-w-0">
          <h2
            id="profile-heading"
            ref={headingRef}
            tabIndex={-1}
            className="type-display text-3xl break-words outline-none sm:text-4xl"
          >
            {displayName}
          </h2>
          <p className="mt-1.5 text-muted-foreground">
            @{profile.login}
            {profile.kind === 'Organization' && <span> (organization)</span>}
          </p>
        </div>
      </div>

      {profile.bio && <p className="max-w-prose text-pretty">{profile.bio}</p>}

      <dl className="grid grid-cols-3 border-y py-4">
        {counts.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse border-l px-3 first:border-l-0 first:pl-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="type-heading text-2xl tabular" title={formatNumber(value)}>
              {formatCompactNumber(value)}
            </dd>
          </div>
        ))}
      </dl>

      <dl className="flex flex-col gap-2.5 text-sm">
        {profile.location && (
          <Fact icon={<MapPin className="size-4" aria-hidden="true" />} label="Location">
            {profile.location}
          </Fact>
        )}
        {profile.company && (
          <Fact icon={<Building2 className="size-4" aria-hidden="true" />} label="Company">
            {profile.company}
          </Fact>
        )}
        {profile.blog && (
          <Fact icon={<Link2 className="size-4" aria-hidden="true" />} label="Website">
            <a
              href={profile.blog}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-primary underline-offset-3 hover:underline"
            >
              {profile.blog.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          </Fact>
        )}
        {isValidDate(profile.createdAt) && (
          <Fact icon={<CalendarDays className="size-4" aria-hidden="true" />} label="Joined">
            Joined GitHub in {formatMonthYear(profile.createdAt)}
          </Fact>
        )}
      </dl>

      <Button asChild variant="outline" className="h-10 self-start bg-card">
        <a href={profile.profileUrl} target="_blank" rel="noopener noreferrer">
          Open profile on GitHub
          <ExternalLink aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </Button>
    </section>
  )
}
