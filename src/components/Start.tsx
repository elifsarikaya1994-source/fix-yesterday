import { Badge, Card, Flex, Heading, Text } from '@radix-ui/themes'
import { DesktopIcon, MobileIcon } from '@radix-ui/react-icons'

type Props = { onPick: (d: 'web' | 'phone') => void }

export function Start({ onPick }: Props) {
  return (
    <main className="start">
      <Flex direction="column" gap="5" className="start-inner">
        <Heading size="7">Which prototype do you want to start with?</Heading>
        <div className="start-cards">
          <button className="start-card" onClick={() => onPick('web')}>
            <Card size="3">
              <Flex direction="column" gap="2">
                <Flex align="center" gap="2">
                  <DesktopIcon width={22} height={22} aria-hidden />
                  <Heading size="5">Web</Heading>
                  <Badge variant="soft">Start here</Badge>
                </Flex>
                <Text size="2" color="gray">The laptop, where yesterday gets fixed.</Text>
              </Flex>
            </Card>
          </button>
          <button className="start-card" onClick={() => onPick('phone')}>
            <Card size="3">
              <Flex direction="column" gap="2">
                <Flex align="center" gap="2">
                  <MobileIcon width={22} height={22} aria-hidden />
                  <Heading size="5">Phone</Heading>
                </Flex>
                <Text size="2" color="gray">The phone, where the timer was started.</Text>
              </Flex>
            </Card>
          </button>
        </div>
        <Text size="2" color="gray">You can switch between them at any time at the top.</Text>
        <Card size="2" variant="surface">
          <Flex direction="column" gap="1">
            <Text size="2" weight="medium">The scenario</Text>
            <Text size="2" color="gray">
              A freelancer signed up yesterday to bill a client by the hour. They planned the afternoon, started a
              timer on their phone on the way to a call, and forgot it. It's Friday, 09:12. Fake data throughout.
            </Text>
          </Flex>
        </Card>
      </Flex>
    </main>
  )
}
