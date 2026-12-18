import { Badge, Card, Flex, Heading, Text } from '@radix-ui/themes'
import { DesktopIcon, MobileIcon } from '@radix-ui/react-icons'

type Props = { onPick: (d: 'web' | 'phone') => void }

export function Start({ onPick }: Props) {
  return (
    <main className="start">
      <Flex direction="column" gap="5" className="start-inner">
        <Flex direction="column" gap="2">
          <Heading size="7">Yesterday doesn't add up</Heading>
          <Text size="3" color="gray">
            You signed up yesterday to bill a client by the hour. You planned the afternoon, started a timer on
            your phone on the way to a call, and forgot it. It's Friday, 09:12.
          </Text>
        </Flex>
        <Text size="3" weight="medium">Where do you want to start?</Text>
        <div className="start-cards">
          <button className="start-card" onClick={() => onPick('web')}>
            <Card size="3">
              <Flex direction="column" gap="2">
                <Flex align="center" gap="2">
                  <DesktopIcon width={22} height={22} aria-hidden />
                  <Heading size="5">Web</Heading>
                  <Badge variant="soft">Start here</Badge>
                </Flex>
                <Text size="2" color="gray">Open your laptop and fix yesterday.</Text>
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
                <Text size="2" color="gray">See what your phone shows this morning.</Text>
              </Flex>
            </Card>
          </button>
        </div>
        <Text size="1" color="gray">You can switch between web and phone at any time at the top. Prototype with fake data.</Text>
      </Flex>
    </main>
  )
}
