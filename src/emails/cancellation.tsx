import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import * as React from 'react'

interface CancellationEmailProps {
  guestName: string
  eventTitle: string
  hadItems: boolean
}

export function CancellationEmail({ guestName, eventTitle, hadItems }: CancellationEmailProps) {
  return (
    <Html dir="rtl" lang="he">
      <Head>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700&display=swap');
          * { font-family: 'Heebo', Arial, sans-serif; }
        `}</style>
      </Head>
      <Preview>ביטלת את השתתפותך ב{eventTitle}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerStyle}>
            <Heading style={headingStyle}>ביטול אושר</Heading>
          </Section>
          <Section style={contentStyle}>
            <Text style={greetingStyle}>שלום {guestName},</Text>
            <Text style={textStyle}>
              ביטלת את השתתפותך ב<strong>{eventTitle}</strong>.
            </Text>
            {hadItems && (
              <Text style={textStyle}>
                הפריטים שרשמת להביא שוחררו ועכשיו פנויים לאחרים.
              </Text>
            )}
            <Text style={smallTextStyle}>
              אם שינית את דעתך, חזור לקישור האירוע ורשום מחדש.
            </Text>
          </Section>
          <Section style={footerStyle}>
            <Text style={footerTextStyle}>בוא.נשב — תיאום מפגשים בקלות</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default CancellationEmail

const bodyStyle = { backgroundColor: '#f5f5f5', margin: '0', padding: '0', direction: 'rtl' as const }
const containerStyle = { backgroundColor: '#ffffff', margin: '0 auto', maxWidth: '560px', borderRadius: '8px', overflow: 'hidden' }
const headerStyle = { backgroundColor: '#6b7280', padding: '32px 24px', textAlign: 'center' as const }
const headingStyle = { color: '#ffffff', fontSize: '24px', fontWeight: '700', margin: '0' }
const contentStyle = { padding: '32px 24px' }
const greetingStyle = { fontSize: '18px', fontWeight: '700', color: '#111827', margin: '0 0 8px' }
const textStyle = { fontSize: '16px', color: '#374151', margin: '0 0 16px', lineHeight: '1.6' }
const smallTextStyle = { fontSize: '14px', color: '#6b7280', margin: '0' }
const footerStyle = { backgroundColor: '#f9fafb', padding: '16px 24px', textAlign: 'center' as const }
const footerTextStyle = { fontSize: '12px', color: '#9ca3af', margin: '0' }
