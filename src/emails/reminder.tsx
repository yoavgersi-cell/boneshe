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
import { formatHebrewDate, formatHebrewTime } from '../lib/utils'

interface ReminderEmailProps {
  guestName: string
  eventTitle: string
  eventDate?: string | null
  eventTime?: string | null
  eventLocation?: string | null
  itemsSummary?: string | null
  cancelUrl: string
}

export function ReminderEmail({
  guestName,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  itemsSummary,
  cancelUrl,
}: ReminderEmailProps) {
  return (
    <Html dir="rtl" lang="he">
      <Head>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700&display=swap');
          * { font-family: 'Heebo', Arial, sans-serif; }
        `}</style>
      </Head>
      <Preview>תזכורת — {eventTitle} {eventDate ? `ב${formatHebrewDate(eventDate)}` : ''}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerStyle}>
            <Heading style={headingStyle}>⏰ תזכורת</Heading>
            <Text style={subheadingStyle}>{eventTitle}</Text>
          </Section>
          <Section style={contentStyle}>
            <Text style={greetingStyle}>שלום {guestName},</Text>
            <Text style={textStyle}>זוהי תזכורת על <strong>{eventTitle}</strong> שאישרת הגעה אליו.</Text>
            {(eventDate || eventLocation) && (
              <Section style={detailsBoxStyle}>
                {eventDate && <Text style={detailStyle}>📅 {formatHebrewDate(eventDate)}</Text>}
                {eventTime && <Text style={detailStyle}>🕐 {formatHebrewTime(eventTime)}</Text>}
                {eventLocation && <Text style={detailStyle}>📍 {eventLocation}</Text>}
              </Section>
            )}
            {itemsSummary && (
              <Section style={itemsBoxStyle}>
                <Text style={itemsLabelStyle}>אתה מביא:</Text>
                <Text style={itemsValueStyle}>{itemsSummary}</Text>
              </Section>
            )}
            <Text style={smallTextStyle}>
              לא יכול להגיע? <a href={cancelUrl} style={cancelLinkStyle}>לחץ כאן לביטול</a>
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

export default ReminderEmail

const bodyStyle = { backgroundColor: '#f5f5f5', margin: '0', padding: '0', direction: 'rtl' as const }
const containerStyle = { backgroundColor: '#ffffff', margin: '0 auto', maxWidth: '560px', borderRadius: '8px', overflow: 'hidden' }
const headerStyle = { backgroundColor: '#f59e0b', padding: '32px 24px', textAlign: 'center' as const }
const headingStyle = { color: '#ffffff', fontSize: '24px', fontWeight: '700', margin: '0 0 8px' }
const subheadingStyle = { color: '#fef3c7', fontSize: '18px', margin: '0' }
const contentStyle = { padding: '32px 24px' }
const greetingStyle = { fontSize: '18px', fontWeight: '700', color: '#111827', margin: '0 0 8px' }
const textStyle = { fontSize: '16px', color: '#374151', margin: '0 0 24px', lineHeight: '1.6' }
const detailsBoxStyle = { backgroundColor: '#f9fafb', borderRadius: '8px', padding: '16px', margin: '0 0 24px' }
const detailStyle = { fontSize: '15px', color: '#374151', margin: '0 0 8px' }
const itemsBoxStyle = { backgroundColor: '#eff6ff', borderRadius: '8px', padding: '16px', margin: '0 0 24px', borderRight: '4px solid #3b82f6' }
const itemsLabelStyle = { fontSize: '13px', fontWeight: '700', color: '#3b82f6', margin: '0 0 4px' }
const itemsValueStyle = { fontSize: '15px', color: '#1e40af', margin: '0', fontWeight: '500' }
const smallTextStyle = { fontSize: '14px', color: '#6b7280', margin: '0' }
const cancelLinkStyle = { color: '#ef4444' }
const footerStyle = { backgroundColor: '#f9fafb', padding: '16px 24px', textAlign: 'center' as const }
const footerTextStyle = { fontSize: '12px', color: '#9ca3af', margin: '0' }
